import '../utils';
import { initialize } from '../utils/registry';

initialize(__filename, async (part, input, { isTest, verbose }) => {
  let acc = 2026;
  for (const line of input.map((i) => i.replace('acc = ', ''))) {
    // Parsing
    const [op, condition] = line.split(' if ');
    const value = op.replace('acc ', '').replace('+ ', '').asNumber();
    const [condOp, condValueRaw] = condition
      ? condition.replace('acc ', '').split(' ')
      : [undefined, undefined];

    // More parsing
    const [a, b] = op.startsWith('acc') ? [acc, value] : [value, acc];
    const additive = op.split(' ')[1] == '+';

    // Counting
    if (
      condOp == undefined ||
      condValueRaw == undefined ||
      (condOp == '<'
        ? acc < condValueRaw.asNumber()
        : acc > condValueRaw.asNumber())
    ) {
      acc = additive ? a + b : a - b;
    }
  }
  return acc;
}).tests(
  `acc = acc + 48 if acc < 460
acc = 1538 - acc
acc = 2109 - acc if acc > 1055
acc = acc + 513
acc = acc + -8 if acc > 1554
acc = 3937 - acc
acc = 4773 - acc if acc > 2385
acc = acc + 1 if acc > 2380
acc = 4765 - acc if acc < 2382
acc = acc + -1 if acc < 2384
acc = 4769 - acc if acc < 2385
acc = acc + -359`.split('\n'),
  3545
);
