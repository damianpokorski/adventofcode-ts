import '../utils';
import { Grid } from '../utils';
import { initialize } from '../utils/registry';

initialize(__filename, async (part, input, { isTest, verbose }) => {
  const steps: number[] = [];
  for (const chunk of input
    .join('\n')
    .split('\n\n')
    .map((chunk) => chunk.split('\n'))) {
    const g = Grid.fromStrings(chunk);

    // Part 1
    if (part == 1) {
      const distances: number[] = [];
      for (const [robot] of g.asVectors().filter(([, value]) => value == '@')) {
        for (const end of g.bfs(robot, (v) =>
          g.neighbours(v).filter((n) => g.get(n.x, n.y) != '#')
        ).iterator) {
          if (g.get(end.node.x, end.node.y) == 'S') {
            distances.push(end.depth);
            break;
          }
        }
      }
      steps.push(distances.sum());
    }
  }
  return steps.reduce((a, b) => a * b, 1);
}).tests(
  `###################
#@#...#@....#@....#
#.#.#.#.###.#.#####
#...#.#.#.#.#.#...#
#.#####.#.#.#.#.#.#
#....S#...#S#...#S#
###################

#########################
#@..#.#@....#@..#.#@....#
#.###.#.#####.#.#.#####.#
#.....#.#...#.#.#.#.#...#
#####.#.#.###.###.#.#.###
#....S#....S#....S#....S#
#########################

#########################
#@..#...#@....#.#@......#
#.#.#.#.#.#####.#.#.#####
#.#...#.#.#.....#.#.....#
#.#######.#.###.#.#####.#
#...#...#.#...#.#.#...#.#
#.#.#.###.###.#.#.###.#.#
#.#....S#.....#S#...#..S#
#########################
`.split('\n'),
  48384,
  11424
);
