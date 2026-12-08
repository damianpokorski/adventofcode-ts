import { type Arith, init } from 'z3-solver';
import '../utils';
import { Vector } from '../utils';
import { initialize } from '../utils/registry';

type Ctx = 'points';
export type Point = { x: Arith<Ctx>; y: Arith<Ctx> };

initialize(__filename, async (part, input) => {
  const { Context } = await init();
  const { Real, Solver, Or, isRealVal } = Context<Ctx>('points');
  const solver = new Solver();
  const points = new Map<string, Point>();

  // Get or create the Z3 variables for a label
  const point = (label: string): Point => {
    let p = points.get(label);
    if (!p) {
      p = { x: Real.const(`${label}.x`), y: Real.const(`${label}.y`) };
      points.set(label, p);
    }
    return p;
  };

  // Convert input to z3 constraints
  for (const line of input) {
    const [label] = line.split(' ')!;
    if (line.includes('is at')) {
      const [x, y] = line.replace(`${label} is at`, '').split(',').asNumbers();
      const p = point(label);
      solver.add(p.x.eq(x), p.y.eq(y));
    }
    if (line.includes('from')) {
      const [x, y, target] = line
        .replace(`${label} is `, '')
        .replace(' from ', ',')
        .split(',');

      // z3 offset constraints
      const p = point(label);
      const t = point(target);
      solver.add(p.x.eq(t.x.add(x.asNumber())), p.y.eq(t.y.add(y.asNumber())));
    }
    if (line.includes('between')) {
      const [a, b] = line
        .replace(`${label} is between `, '')
        .replace(' and ', ' ')
        .split(' ');

      // z3 between constraints
      const p = point(label);
      const pa = point(a);
      const pb = point(b);
      solver.add(p.x.mul(2).eq(pa.x.add(pb.x)), p.y.mul(2).eq(pa.y.add(pb.y)));
    }
  }

  /**
   * Solve for one label. Returns undefined if the label is unknown, the rules
   * contradict each other, or the rules allow more than one position for it.
   */
  const solveFor = async (label: string): Promise<Vector | undefined> => {
    if (!points.has(label)) return undefined;
    if ((await solver.check()) !== 'sat') return undefined;

    const { x, y } = points.get(label)!;
    const model = solver.model();
    const vx = model.eval(x, true);
    const vy = model.eval(y, true);

    // Uniqueness check - can the label sit anywhere else and still satisfy every rule?
    solver.push();
    solver.add(Or(x.neq(vx), y.neq(vy)));
    const unique = (await solver.check()) === 'unsat';
    solver.pop();

    const toNumber = (value: unknown) => {
      if (!isRealVal(value))
        throw new Error(`Expected a number from Z3, got ${value}`);

      // Z3 gives rationals as strings like "10185" or "-3/2".
      const [n, d] = value.asString().split('/');
      return d ? Number(n) / Number(d) : Number(n);
    };
    return unique ? new Vector(toNumber(vx), toNumber(vy)) : undefined;
  };
  return (await solveFor(part == 1 ? 'SHOVEL' : 'X'))?.toString() ?? -1;
}).tests(
  `A is at 10606,13707
B is +17,-161 from A
C is -91,+60 from D
E is at 10379,13888
G is +0,-0 from H
SHOVEL is between F and C
F is at 9960,13817
D is between E and B`.split('\n'),
  '10185,13797',
  -1
);
