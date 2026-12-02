import '../utils';
import { initialize } from '../utils/registry';

initialize(__filename, async (part, input, { isTest, verbose }) => {
  const pattern = 'roygbv';
  const waypoints = [...input].shift()!.split('');
  const path = [...pattern.split('')];

  // Sort waypoints based on the optimised route
  if (part == 2) {
    const optimised = `rvbgyorvbgyo`;
    waypoints.sort((b, a) => {
      return optimised.indexOf(a) > optimised.indexOf(b) ? -1 : 1;
    });
  }

  // Keep going through waypoints
  let traversed = 0;
  while (waypoints.length > 0) {
    const next = waypoints.shift();
    const offset = path.findIndex(
      (point, index) => index != 0 && point == next
    );
    traversed += offset == -1 ? pattern.length : offset;
    path.splice(0, offset);
    path.push(...pattern);
  }
  return traversed;
})
  .tests(`obbvb`.split('\n'), 16)
  .test(2, 'rybryb'.split('\n'), 32)
  .test(2, 'vrvbvg'.split('\n'), 33)
  .test(2, 'groovyyoyo'.split('\n'), 55)
  .test(2, 'roygbvroygbvroygbv'.split('\n'), 103);
