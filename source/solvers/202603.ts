import '../utils';
import { Grid } from '../utils';
import { initialize } from '../utils/registry';

initialize(__filename, async (part, input, { isTest, verbose }) => {
  const grid = Grid.fromStrings(input);
  return grid
    .iterate()
    .map(([vector]) => {
      let validSquares = 0;

      for (let scale = 1; ; scale++) {
        const buildSquare = (x: number, y: number, rotation: number) => [
          grid.tryGet(x + rotation, y, undefined),
          grid.tryGet(x + scale, y + rotation, undefined),
          grid.tryGet(x + scale - rotation, y + scale, undefined),
          grid.tryGet(x, y + scale - rotation, undefined)
        ];

        // Check opposite corner if it's OOB
        if (
          grid.tryGet(vector.x + scale, vector.y + scale, undefined) ===
          undefined
        ) {
          break;
        }

        // Rotation fannagling - confidently ignoring the this that go OOB
        for (let rotation = 0; rotation < (part == 2 ? scale : 1); rotation++) {
          const corners = buildSquare(vector.x, vector.y, rotation);
          validSquares += corners.every((c) => c == '#') ? 1 : 0;
        }
      }

      return validSquares;
    })
    .toArray()
    .sum();
})
  .test(
    1,
    `#####
#####
#####
#####
#####`.split('\n'),
    30
  )
  .test(
    2,
    `

  #######
  #######
  #######
  #######
  #######
  #######
  #######
  `.split('\n'),
    196
  )
  .test(
    2,
    `
.#...
....#
.....
#....
...#.`.split('\n'),
    1
  );
