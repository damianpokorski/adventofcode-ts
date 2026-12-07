import { basename } from 'node:path';

export type Years = 2023 | 2024 | '.';

export type Days =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20
  | 21
  | 22
  | 23
  | 24
  | 25
  | '.';

export type Part = 1 | 2 | '.';
export interface Options {
  verbose?: boolean;
  isTest?: boolean;
}
export type Solution = (
  part: Part,
  input: string[],
  options: Options
) => Promise<string | number | undefined>;

/** Naughty global state for convenient */
export const registry = {} as Record<Years, Record<Days, Solution>>;

/** Registers new puzzle */
export const register = (
  year: Years,
  day: Days,
  solution: Solution
): Solution => {
  // Create year entry if it does not exist
  registry[year] = registry[year] ?? {};

  // Add day entry
  registry[year][day] = solution;
  return solution;
};

export const filenameToYear = (filename: string) =>
  parseInt(basename(filename).substring(0, 4)) as Years;
export const filenameToDay = (filename: string) =>
  parseInt(basename(filename).substring(4, 6)) as Days;

/**
 * Utility function for getting selected items out of registry
 * @param predicate
 * @returns
 */
export const getRegistryItems = (
  predicate: (year: Years, day: Days) => boolean
) => {
  return (
    Object.entries(registry).flatMap(([year, days]) =>
      Object.entries(days).map(([day, fn]) => [year, day, fn])
    ) as [Years, Days, Solution][]
  ).filter(([year, day]) => predicate(year, day));
};

export type TestCase = {
  input: string[];
  expectedResult: string;
};

export type TestOutcome = {
  testsPassed: number;
  total: number;
  ok: boolean;
};

/** Registering test data */
/* Year/Day/Part = TestCase[] */
export const testRegistry = {} as Record<
  Years,
  Record<Days, Record<Part, TestCase[]>>
>;
export const addTest = (
  filename: string,
  part: Part,
  input: string[],
  expectedResult: string
) => {
  const year = filenameToYear(filename);
  const day = filenameToDay(filename);

  testRegistry[year] =
    testRegistry[year] ?? ({} as Record<Days, Record<Part, TestCase[]>>);
  testRegistry[year][day] =
    testRegistry[year][day] ?? ({} as Record<Part, TestCase[]>);
  testRegistry[year][day][part] = testRegistry[year][day][part] ?? [];

  testRegistry[year][day][part].push({ input, expectedResult });
};

/** Runs registered solution if found */
export const execute = async (
  year: Years,
  day: Days,
  part: Part,
  input: string[],
  opts: Options
) => {
  if (!registry[year]) {
    throw new Error(`No solutions registered for year: ${year}`);
  }
  if (!registry[year][day]) {
    throw new Error(`No solutions registered for year/day: ${year}/${day}`);
  }

  // Execute & Return particular solution
  return await registry[year][day](part, input, { ...opts, isTest: false });
};

/** Runs registered solution if found */
export const executeTest = async (
  year: Years,
  day: Days,
  part: Part,
  opts: Options
) => {
  if (!registry[year]) {
    throw new Error(`No solutions registered for year: ${year}`);
  }
  if (!registry[year][day]) {
    throw new Error(`No solutions registered for year/day: ${year}/${day}`);
  }

  // Execute tests if available
  const testCases = testRegistry[year]?.[day]?.[part];
  if (!testCases?.length) {
    return undefined;
  }

  let testsPassed = 0;
  for (const [index, { input, expectedResult }] of testCases.entries()) {
    const testResult = await registry[year][day](part, input, {
      ...opts,
      isTest: true
    });
    if (testResult == expectedResult) {
      testsPassed++;
      continue;
    }
    if (opts.verbose) {
      console.log(
        `${year} / ${day} / part ${part} - Test ${testCases.length > 1 ? ` ${index + 1}/${testCases.length} ` : ``}failed - expected ${expectedResult} received ${testResult}`
      );
    }
  }

  return {
    testsPassed,
    total: testCases.length,
    ok: testsPassed == testCases.length
  } satisfies TestOutcome;
};

/**
 * Helper class for chaining commands without having to use __filename ref
 */
export class RegistryHelper {
  private year: Years;
  private day: Days;
  constructor(public filename: string) {
    this.year = filenameToYear(this.filename);
    this.day = filenameToDay(this.filename);
  }

  solver(solution: Solution) {
    register(this.year, this.day, solution);
    return this;
  }

  test(part: Part, input: string[], expectedOutput: string | number) {
    addTest(this.filename, part, input, expectedOutput.toString());
    return this;
  }

  tests(
    input: string[],
    expectedOutputPart1: string | number,
    expectedOutputPart2?: string | number | undefined
  ) {
    addTest(this.filename, 1, input, expectedOutputPart1.toString());
    if (expectedOutputPart2 !== undefined) {
      addTest(this.filename, 2, input, expectedOutputPart2.toString());
    }
    return this;
  }
}

export const initialize = (filename: string, solution: Solution) => {
  return new RegistryHelper(filename).solver(solution);
};
