import '../utils';
import { initialize } from '../utils/registry';

initialize(__filename, async (part, input, { isTest, verbose }) => {
  type Operation = (i: number) => number;

  const ops: Operation[] = input
    .join('')
    .split(' ')
    .map((x) => x.massReplace({ '[': '', ']': '' }))
    .map((rawOp) => {
      // Re organise
      const [arg1, arg2] = (rawOp.match(/\d+/g) ?? []).map(Number);
      const op = (rawOp.match(/\D+/g) ?? []).join('');

      if (op == 'oct') return (x) => parseInt(x.toString(8), 10);
      if (op == 'bksp') return (x) => Math.floor(x / 10);
      if (op == '*') return (x) => x * arg1;
      if (op == '/') return (x) => Math.floor(x / arg1);
      if (op == '->')
        return (x) =>
          parseInt(
            x.toString().replaceAll(arg1.toString(), arg2.toString()),
            10
          );
      return (x) => parseInt(x.toString() + arg1.toString(), 10);
    });

  const resolve = (inputs: Operation[], start: number) =>
    inputs.reduce((value, op) => op(value), start);

  const values = new Set<number>();

  // Part 1 - Cheeky permutation with a twist of allowing dupes
  if (part == 1) {
    for (let i = 0; i < 4; i++) {
      for (const permutation of ops.permutationsWithRepetition(i).iterator) {
        values.add(resolve(permutation, 0));
      }
    }
  }

  // BFS-like - not trackingn the ops, but tracking the starting value before applying the OP
  //
  if (part == 2) {
    for (const output of [0].bfs((last: number) => {
      return ops
        .map((op) => resolve([op], last))
        .filter((value) => value <= 9999);
    }).iterator) {
      values.add(output.node);
    }
  }

  return values.values().toArray().sum();
}).tests(`[9] [*9] [/2] [1->9] [oct] [bksp]`.split('\n'), 4268, 35332647);
