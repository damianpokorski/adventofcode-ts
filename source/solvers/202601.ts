import '../utils';
import { initialize } from '../utils/registry';

initialize(__filename, async (part, input, { isTest, verbose }) => {
  return Object.values(input.asNumbers().groupBy((x) => x))
    .sort((a, b) => (part == 1 ? b.length - a.length : a.length - b.length))
    .slice(0, 3)
    .map((x) => x.shift()!)
    .reduce((a, b) => a * b, 1);
}).tests(
  `57
57
55
57
76
78
57
45
43
78
43
76
43
78
57
45
57
76
43
43
76`.split('\n'),
  186276,
  193050
);
