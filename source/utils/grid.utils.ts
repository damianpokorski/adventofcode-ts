import './array.utils';
import { Vector } from './vector.utils';

const orthogonal = [
  // Up down left right
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 }
];

const diagonals = [
  // Diagonals clockwise, starting top right
  { x: 1, y: -1 },
  { x: 1, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: -1 }
];

const directions = [...orthogonal, ...diagonals];

export type GridWalk<T> = (
  vector: Vector,
  cell: T,
  depth: number
) => Iterable<Vector>;

/* eslint-disable @typescript-eslint/prefer-for-of */
export class Grid<T extends object | string | number | boolean> {
  constructor(public array: T[][]) {}

  toString(mapper?: (v: T) => string) {
    return this.array
      .map((row) =>
        row.map((cell) => (mapper ? mapper(cell) : cell.toString())).join('')
      )
      .join('\n');
  }

  log(mapper?: (v: T) => string) {
    console.log(this.toString(mapper));
  }

  find(predicate: (cell: T) => boolean) {
    return this.array.flat().find(predicate);
  }

  filter(predicate: (cell: T) => boolean) {
    return this.array.flat().filter(predicate);
  }

  has(x: number, y: number) {
    return this.array[y] ? this.array[y][x] !== undefined : false;
  }

  get(x: number, y: number) {
    return this.array[y][x];
  }

  tryGet(x: number, y: number, fallback: T | undefined) {
    return this.has(x, y) ? this.get(x, y) : fallback;
  }

  set(x: number, y: number, value: T) {
    this.array[y][x] = value;
    return this;
  }

  findLocationOf(predicate: (cell: T) => boolean): Vector | undefined {
    for (let y = 0; y < this.array.length; y++) {
      for (let x = 0; x < this.array[y].length; x++) {
        if (predicate(this.array[y][x])) {
          return new Vector(x, y);
        }
      }
    }
  }

  asVectors() {
    const output: [Vector, T][] = [];
    for (let y = 0; y < this.array.length; y++) {
      for (let x = 0; x < this.array[y].length; x++) {
        output.push([new Vector(x, y), this.array[y][x]]);
      }
    }
    return output;
  }

  isEdge(vector: Vector) {
    return (
      vector.x == 0 ||
      vector.y == 0 ||
      vector.x == this.array[0].length - 1 ||
      vector.y == this.array.length - 1
    );
  }

  static createAndFill<T extends object | string | number | boolean>(
    x: number,
    y: number,
    valueFactory: (vector: Vector) => T
  ) {
    return new Grid<T>(
      [...new Array(y)].map((yIndex) =>
        [...new Array(x)].map((xIndex) =>
          valueFactory(new Vector(xIndex, yIndex))
        )
      )
    );
  }

  static fromStrings(input: string[]) {
    return new Grid(input.map((row) => row.split('')));
  }

  transpose() {
    return new Grid(
      this.array[0].map((col, c) =>
        this.array.map((row, r) => this.array[r][c])
      )
    );
  }

  *iterate() {
    for (let y = 0; y < this.array.length; y++) {
      for (let x = 0; x < this.array[y].length; x++) {
        yield [new Vector(x, y), this.array[y][x]] as [Vector, T];
      }
    }
  }

  neighbours(vector: Vector) {
    return orthogonal
      .map((offset) => new Vector(vector.x + offset.x, vector.y + offset.y))
      .filter((v) => this.has(v.x, v.y));
  }

  private starting(starts: Vector | Vector[]) {
    return (Array.isArray(starts) ? starts : [starts]).filter((v) =>
      this.has(v.x, v.y)
    );
  }

  private reachable(vector: Vector, depth: number, next: GridWalk<T>) {
    return [...next(vector, this.get(vector.x, vector.y), depth)].filter((n) =>
      this.has(n.x, n.y)
    );
  }

  bfs(starts: Vector | Vector[], next: GridWalk<T>) {
    return this.starting(starts).bfs<Vector>(
      (vector, depth) => this.reachable(vector, depth, next),
      (vector) => vector.hash()
    );
  }

  dfs(starts: Vector | Vector[], next: GridWalk<T>) {
    return this.starting(starts).dfs<Vector>(
      (vector, depth) => this.reachable(vector, depth, next),
      (vector) => vector.hash()
    );
  }

  getAdjacent = (offsetX = 0, offsetY = 0) => {
    return directions
      .map(
        (offset) => (this.array[offsetY + offset.y] ?? [])[offsetX + offset.x]
      )
      .filter((x) => x !== undefined);
  };
  getAdjacentDiagonal = (offsetX = 0, offsetY = 0) => {
    return diagonals
      .map(
        (offset) => (this.array[offsetY + offset.y] ?? [])[offsetX + offset.x]
      )
      .filter((x) => x !== undefined);
  };
  getAdjacentOrthogonal = (offsetX = 0, offsetY = 0) => {
    return orthogonal
      .map(
        (offset) => (this.array[offsetY + offset.y] ?? [])[offsetX + offset.x]
      )
      .filter((x) => x !== undefined);
  };

  mirrorX() {
    return new Grid<T>(this.array.map((row) => [...row].reverse()));
  }

  mirrorY() {
    return new Grid<T>([...this.array].reverse().map((row) => [...row]));
  }

  rotateClockwise() {
    return this.transpose().mirrorX();
  }

  rotateCounterClockwise() {
    return this.transpose().mirrorY();
  }
}
