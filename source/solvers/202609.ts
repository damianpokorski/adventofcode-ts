import '../utils';
import { Grid, Vector } from '../utils';
import { initialize } from '../utils/registry';

initialize(__filename, async (part, input, { isTest, verbose }) => {
  const g = Grid.fromStrings(input);

  let updated = -1;
  while (updated != 0) {
    updated = 0;
    for (const [v, value] of g.iterate()) {
      const neighbours = g.getAdjacentOrthogonal(v.x, v.y);

      const [u, d, l, r] = [
        g.tryGet(v.x + Vector.Up.x, v.y + Vector.Up.y, undefined),
        g.tryGet(v.x + Vector.Down.x, v.y + Vector.Down.y, undefined),
        g.tryGet(v.x + Vector.Left.x, v.y + Vector.Left.y, undefined),
        g.tryGet(v.x + Vector.Right.x, v.y + Vector.Right.y, undefined)
      ];

      if (value == '.') {
        const matches = {
          '|': ['u', 'd'],
          '-': ['l', 'r'],
          '7': ['l', 'd'],
          J: ['l', 'u'],
          F: ['d', 'r'],
          L: ['u', 'r']
        };

        const unconnectable = Object.entries({
          u: u == undefined || ['#', 'L', 'J', '-'].includes(u),
          d: d == undefined || ['#', '7', 'F', '-'].includes(d),
          l: l == undefined || ['#', '7', 'J', '|'].includes(l),
          r: r == undefined || ['#', 'L', 'F', '|'].includes(r)
        })
          .filter(([k, v]) => v == true)
          .map(([k, v]) => k);

        // If two connections are broken - we can guarantee the other two must be connected
        if (unconnectable.length == 2) {
          for (const [match, requirements] of Object.entries(matches)) {
            if (
              requirements.every(
                (requirement) => unconnectable.includes(requirement) == false
              )
            ) {
              console.log(`Setting ${match} due to unconnectable definitions`);
              g.set(v.x, v.y, match);
              updated++;
            }
          }
        }

        const connectable = Object.entries({
          u: u && u !== '#' && ['7', 'F', '|'].includes(u),
          d: d && d !== '#' && ['L', 'J', '|'].includes(d),
          l: l && l !== '#' && ['L', 'F', '-'].includes(l),
          r: r && r !== '#' && ['J', '7', '-'].includes(r)
        })
          .filter(([k, v]) => v == true)
          .map(([k, v]) => k);

        if (connectable.length == 2) {
          for (const [match, requirements] of Object.entries(matches)) {
            if (
              requirements.every((requirement) =>
                connectable.includes(requirement)
              )
            ) {
              console.log(`Setting ${match}`);
              g.set(v.x, v.y, match);
              updated++;
            }
          }
        }
      }
    }
  }
  g.log();

  const printingTime = {
    '|': 2,
    '-': 3,
    F: 5,
    '7': 7,
    L: 11,
    J: 13
  } as Record<string, number>;

  let sum = 0;
  for (const [v, value] of g.iterate()) {
    if (printingTime[value] !== undefined) {
      sum += printingTime[value] * (1 + v.y + v.x * 1000);
    }
  }

  console.log({ sum });
  return sum;
}).tests(
  `..........
.|.F..|...
..|....-..
...L.F-..J
L...#...-.
.....-...|
..7#L..|..
|.........
..||..-.-.
..........`.split('\n'),
  1853455
);
