import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Argument, Option, program } from 'commander';
import { terminal } from 'terminal-kit';
import './solvers';
import {
  type Days,
  error,
  executeTest,
  getRegistryItems,
  info,
  type Part,
  silence,
  type Years
} from './utils';

export * from './utils/registry';
export const command = (command: string[]) => {
  return program
    .name('adventofcode')
    .command('solve')
    .description('Begins solving specific advent of code issue')
    .addArgument(
      new Argument('<year>', 'Year to pick puzzles from')
        .choices([
          '.',
          '2015',
          '2016',
          '2017',
          '2018',
          '2019',
          '2020',
          '2021',
          '2022',
          '2023',
          '2024',
          '2025',
          '2026'
        ])
        .argOptional()
    )
    .addArgument(
      new Argument('<day>', 'Day to solve puzle off')
        .choices([...new Array(25)].map((_, i) => (i + 1).toString()))
        .argOptional()
    )
    .addArgument(
      new Argument('<part>', 'Day to solve puzle off')
        .choices(['1', '2', '.'])
        .argOptional()
    )
    .addOption(
      new Option(
        '--tests-required',
        'Requires tests to run before executing against real data'
      ).default(true)
    )
    .addOption(
      new Option(
        '--no-tests-required',
        'Does not require tests to be passing before running'
      )
    )
    .addOption(
      new Option(
        '--verbose',
        'Adds extra infoging flag to the puzzle solvers'
      ).default(false)
    )
    .addOption(
      new Option(
        '--markdown',
        'Outputs markdown table instead of nice terminal table'
      ).default(false)
    )
    .action(
      async (
        selectedYear: Years,
        selectedDay: Days,
        part: Part,
        options: { testsRequired: boolean; verbose: boolean; markdown: boolean }
      ) => {
        // Flatter registry
        const puzzles = getRegistryItems((year, day) => {
          return (
            [undefined, '.', year].includes(selectedYear) &&
            [undefined, '.', day].includes(selectedDay)
          );
        });
        const parts = (part == undefined ? [1, 2] : [part]) as Part[];

        // If no solvers found in registry, create a new solver from template
        if (
          puzzles.length == 0 &&
          selectedYear !== '.' &&
          selectedDay !== '.'
        ) {
          info(
            `Failed to find solution for ${selectedYear}/${selectedDay} Part: ${parts.join(',')}... `
          );
          const solutionFile = `./source/solvers/${selectedYear}${selectedDay.toString().padStart(2, '0')}.ts`;
          const puzzleFile = `./.input/${selectedYear}${selectedDay.toString().padStart(2, '0')}.txt`;
          if (!existsSync(solutionFile)) {
            cpSync(`./source/solvers/TEMPLATE`, solutionFile);
            writeFileSync(puzzleFile, '', { encoding: 'utf-8' });
            info(
              `Created a new placeholder entry for missing puzzle & empty puzzle file`
            );
            // Run prestart file - which adds missing import - which triggers a refresh if you're in watch mode
            process.exit(1);
          }
        }

        // Iterate through all solutions
        const table = [['Year', 'Day', 'Part', 'Test', 'Duration', 'Result']];
        for (const [year, day, solution] of puzzles) {
          const path = `./.input/${year}${day.toString().padStart(2, '0')}.txt`;

          if (!existsSync(path)) {
            error(`No puzzle file found in: ${path} creating empty`);
            writeFileSync(path, '', { encoding: 'utf-8' });
            continue;
          }
          const data = readFileSync(path, { encoding: 'utf-8' }).split('\n');

          for (const currentPart of parts) {
            // Run the test
            const startTest = performance.now();
            silence(options.verbose == false);
            const testResult = await executeTest(
              year,
              day,
              currentPart,
              options
            );
            silence(false);
            const testDuration = (performance.now() - startTest).toFixed(2);

            const skipped = !(
              options.testsRequired == false ||
              (options.testsRequired && testResult?.ok == true)
            );

            // Run the solver
            silence(options.verbose == false);
            const start = performance.now();
            const result = skipped
              ? 'Skipped'
              : ((await solution(currentPart, data, options)) ?? '').toString();
            silence(false);
            const duration = (performance.now() - start).toFixed(2);

            // Only show the pass counter once there is more than one test case
            const testCount =
              testResult != undefined && testResult.total > 1
                ? `${testResult.testsPassed}/${testResult.total} `
                : '';

            // Tabulate
            table.push([
              `${year}`,
              `${day}`,
              `${currentPart}`,
              testResult == undefined
                ? ''
                : testResult.ok
                  ? `🟩 ${testCount}${testDuration}ms`
                  : `🟥 ${testCount}`.trimEnd(),
              !skipped ? `${duration}ms` : '',
              result
            ]);
          }
        }
        if (options.markdown) {
          const starCounters = table
            .slice(1)
            .groupByToEntries((value) => value[0])
            .map(
              ([year, values]) =>
                [
                  year,
                  values
                    .map((result) => (result.includes('Skipped') ? 0 : 1))
                    .sum()
                ] as [string, number]
            );
          console.log(
            `Total stars: ${starCounters.map(([_, stars]) => stars).sum()}`
          );
          console.log(
            starCounters
              .reverse()
              .map(
                ([year, stars]) =>
                  `${year}: ${stars} stars \n ${''.padEnd(stars, '⭐')}`
              )
              .join('\n')
          );
          console.log('\n');
          for (let i = 0; i < table.length; i++) {
            if (i == 1) {
              console.log(`|${table[i].map(() => '---').join('|')}|`);
            }
            console.log(`|${table[i].join('|')}|`);
          }
          return;
        }
        terminal.table(
          table.map((row, index) => {
            // Empty repeated cells
            return row
              .map((cell, cellIndex) =>
                index == 0 || cellIndex > 2
                  ? cell
                  : table[index - 1][cellIndex] == cell
                    ? ''
                    : cell
              )
              .map((cell) => ` ${cell} `);
          }),
          { fit: false, hasBorder: true, borderChars: 'lightRounded' }
        );
      }
    )
    .parseAsync(command);
};

// Auto call the command if not in unit test context
if (process.env.NODE_ENV !== 'test') {
  (async () => {
    await command(process.argv);
  })();
}
