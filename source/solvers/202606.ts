import '../utils';
import { bfsPath, Grid, Vector } from '../utils';
import { initialize } from '../utils/registry';

// TODO: There's gotta be some obvious simplifications here, lets circle back

initialize(__filename, async (part, input, { isTest }) => {
  const map = new Map<number, number[]>();
  for (const entry of input) {
    const [aRaw, b] = entry.split(`-`);
    const a = parseInt(aRaw, 10);
    const c = b.split(',').asNumbers();
    map.set(a, [...(map.get(a) ?? []), ...c]);
    for (const otherDirection of c) {
      map.set(otherDirection, [...(map.get(otherDirection) ?? []), a]);
    }
  }

  // Lets play it like a physical puzzle
  // - Read the box description & create space on the table
  const edge = Math.sqrt(map.keys().toArray().length);
  const center = Math.floor(edge / 2);
  let grid = Grid.createAndFill<number>(edge, edge, () => -1);

  // - Find the corners
  const corners = map
    .entries()
    .filter(([, connections]) => connections.length == 2)
    .toArray()
    .map(([key]) => key);

  // Place a corner at random
  grid.set(0, 0, corners[0]);

  // Figure out the edges
  const edges = [] as number[][];
  const shortestEdge = new Map<number, Map<number, number[]>>();

  // BFS to build the edges
  for (const corner of corners) {
    for (const bfs of [corner].bfs((node: number, depth: number) => {
      return map.get(node) ?? [];
    }).iterator) {
      // TODO: Maybe swap to pairwise search here?
      if (bfs.depth > 0 && corners.includes(bfs.node)) {
        const hasSolution = shortestEdge.get(corner)?.get(bfs.node);
        if (hasSolution == undefined || hasSolution.length > bfs.depth) {
          // Once we have a corner - lets avoid duplications
          if (
            edges.every(
              (path) =>
                !(path.join(`/`) == bfsPath(bfs).join(`/`)) &&
                !([...path].reverse().join(`/`) == bfsPath(bfs).join(`/`))
            )
          ) {
            if (
              bfsPath(bfs).filter((node) => corners.includes(node)).length == 2
            ) {
              edges.push(bfsPath(bfs));
            }
          }
        }
      }
    }
  }
  edges.sort((a, b) => (a.length > b.length ? 1 : -1));

  // Place top edge
  let topEdge = edges.find((nodes) => nodes.includes(corners[0]))!;
  topEdge = topEdge[0] !== corners[0] ? topEdge?.reverse() : topEdge;
  for (let i = 0; i < topEdge.length; i++) {
    grid.set(i, 0, topEdge[i]);
  }

  // Now lets do right edge
  let rightEdge = edges.find(
    (nodes) =>
      nodes.includes(topEdge[topEdge.length - 1]) &&
      nodes.includes(topEdge[0]) == false
  )!;
  rightEdge =
    rightEdge[0] !== topEdge[topEdge.length - 1]
      ? rightEdge?.reverse()
      : rightEdge;
  for (let i = 0; i < rightEdge.length; i++) {
    grid.set(edge - 1, i, rightEdge[i]);
  }

  // Now lets do left edge
  let leftEdge = edges.find(
    (nodes) =>
      nodes.includes(corners[0]) &&
      nodes.includes(topEdge[topEdge.length - 1]) == false
  )!;
  leftEdge = leftEdge[0] !== corners[0] ? leftEdge?.reverse() : leftEdge;
  for (let i = 0; i < leftEdge.length; i++) {
    grid.set(0, i, leftEdge[i]);
  }

  // Bottom edge
  let bottomEdge = edges.find(
    (nodes) =>
      nodes.includes(rightEdge[rightEdge.length - 1]) &&
      nodes.includes(leftEdge[leftEdge.length - 1])
  )!;
  bottomEdge =
    bottomEdge[0] !== leftEdge[leftEdge.length - 1]
      ? bottomEdge?.reverse()
      : bottomEdge;
  for (let i = 0; i < bottomEdge.length; i++) {
    grid.set(i, edge - 1, bottomEdge[i]);
  }

  // Now lets iterate through grid & resolve step by step
  const resolved = new Set([
    ...topEdge,
    ...rightEdge,
    ...leftEdge,
    ...bottomEdge
  ]);
  for (let x = 0; x < edge; x++) {
    for (let y = 0; y < edge; y++) {
      // Empty cell
      if (grid.get(x, y) == -1) {
        // Find cells with 2 resolved adjecent bits - we can find a matching puzzle piece to slot it
        const neighbourConnections = grid
          .getAdjacentOrthogonal(x, y)
          .filter((node) => node !== -1)
          .map((node) =>
            map.get(node)!.filter((node) => resolved.has(node) == false)
          );

        if (neighbourConnections.length >= 2) {
          // Go through possible solutions - and collapse to values we know are allowed
          const match = neighbourConnections[0].find((node) =>
            neighbourConnections.every((neighbours) =>
              neighbours.includes(node)
            )
          );
          if (match !== undefined) {
            grid.set(x, y, match);
            resolved.add(match);
          }
        }
      }
    }
  }

  // Find center
  if (part == 1) {
    return grid.get(center, center);
  }

  const expected = {
    a: isTest ? new Vector(11, 20) : new Vector(47, 30),
    b: isTest ? new Vector(10, 22) : new Vector(29, 59),
    c: isTest ? new Vector(12, 20) : new Vector(56, 35)
  };
  const offsetAB = expected.a.subtract(expected.b);
  const offsetBC = expected.b.subtract(expected.c);
  const offsetAC = expected.a.subtract(expected.c);

  for (let mX = 0; mX < 2; mX++) {
    for (let mY = 0; mY < 2; mY++) {
      for (let i = 0; i < 4; i++) {
        const [a] = grid.asVectors().find(([v, id]) => id == 1)!;
        const [b] = grid.asVectors().find(([v, id]) => id == 2)!;
        const [c] = grid.asVectors().find(([v, id]) => id == 3)!;
        if (
          a.subtract(b).equals(offsetAB) &&
          b.subtract(c).equals(offsetBC) &&
          a.subtract(c).equals(offsetAC)
        ) {
          const offset = a.subtract(expected.a).multiply(new Vector(-1, -1));
          return grid
            .asVectors()
            .find(([v, id]) => id == (isTest ? 7 : 2026))![0]
            .add(offset)
            .toString();
        }
        grid = grid.rotateClockwise();
      }
      grid = grid.mirrorX();
    }
    grid = grid.mirrorY();
  }
}).tests(
  `7-8
6-9,8
1-4,6
5-7,6,2
9-2,4
3-1
8-3`.split('\n'),
  6,
  '12,22'
);
