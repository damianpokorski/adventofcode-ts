// All of the utils files break conventions :) But it's fun

import { combinations, filter, find, map, permutations } from 'obliterator';
import type { PredicateFunction } from 'obliterator/filter';
import type { MapFunction } from 'obliterator/map';
import type { IntoInterator } from 'obliterator/types';

// Array extensions -  a bit naughty but it's just convenient
declare global {
  interface Array<T> {
    /**
     * Filters & removes repeated objects from an array - only works for scalar values (strings, numbers etc)
     */
    distinct(hash?: (a: T) => string | number): T[];

    /**
     * Zips it together with another array of matching type
     * @param other Other array
     * @param enforceLengthMatch whether it should reject if array lengths are different
     */
    zip(other: T[], enforceLengthMatch?: boolean): [T, T][];

    /**
     * Sums up an array of numbers using reduction
     */
    sum<T extends number>(): T;

    /**
     * Counts entries matching predicate
     */
    count<T>(predicate: (arg0: T) => boolean): number;

    /**
     * Groups object into a hashmap of arrays
     * @param keyGenerator - generates a key to be used in a dashmap
     */
    groupBy<U extends string | number>(
      keyGenerator: (value: T) => U
    ): Record<U, T[]>;

    groupByToEntries<U extends string | number>(
      keyGenerator: (value: T) => U
    ): [U, T[]][];

    /**
     * Returns array result in form of pairs, e.g.
     * [1,2,3,4,5]
     * [[1,2], [2,3], [3,4], [4,5]]
     */
    pairwise(): [T, T][];

    /**
     * Converts arrays to set of pairs e.g.
     * [1,2,3,4,5]
     * [[1,2], [3,4], [5, undefined]]
     */
    toPairs(): [T, T | undefined][];

    consoleLogItems(message?: string | null): T[];

    /**
     * Abortable high order functions, just pure convenience :)
     */
    abortable<U>(fn: (self: T[]) => U): U | undefined;

    abortableReduce<U>(
      callbackfn: (
        previousValue: U,
        currentValue: T,
        currentIndex: number,
        array: T[]
      ) => U,
      initialValue: U
    ): U;

    abortableMap<U>(
      callbackfn: (value: T, index: number, array: T[]) => U,
      // biome-ignore lint/suspicious/noExplicitAny: Making TS Happy
      thisArg?: any
    ): U[];

    // Had enough writing map -> parseInt
    asNumbers(): number[];

    // Cheeky iterator implementations
    combinations(size: number): Obliterated<T[]>;
    permutations(size: number): Obliterated<T[]>;
    permutationsWithRepetition(size: number): Obliterated<T[]>;
    bfs<T>(
      getNeighbors: (node: T, depth: number) => Iterable<T>,
      hash?: (node: T) => string | number
    ): Obliterated<BfsStep<T>>;
    dfs<T>(
      getNeighbors: (node: T, depth: number) => Iterable<T>,
      hash?: (node: T) => string | number
    ): Obliterated<DfsStep<T>>;

    transpose(): T[];
    rotateClockwise(): T[];

    range(start: number, end: number): number[];
  }

  interface String {
    massReplace(replaces: Record<string, string>): string;
  }
}

if (!Array.prototype.distinct) {
  Array.prototype.distinct = function <T>(hash?: (arg: T) => string | number) {
    if (hash) {
      return Object.values(
        this.reduce(
          (hashmap, value) => {
            hashmap[hash(value)] = value;
            return hashmap;
          },
          {} as Record<string | number, T>
        )
      );
    }
    return [...new Set<T>([...this])];
  };
}

if (!Array.prototype.zip) {
  Array.prototype.zip = function <T>(other: T[], enforceLengthMatch = true) {
    if (enforceLengthMatch && this.length !== other.length) {
      throw new Error('Attempting to zip arrays of mismatched sizes');
    }

    const result = [] as [T, T][];
    for (let i = 0; i < this.length; i++) {
      result.push([this[i], other[i]]);
    }
    return result;
  };
}

if (!Array.prototype.sum) {
  Array.prototype.sum = function <T extends number>() {
    return this.reduce((a, b) => a + b, 0) as T;
  };
}

if (!Array.prototype.count) {
  Array.prototype.count = function <T>(predicate: (arg0: T) => boolean) {
    let counter = 0;
    for (let i = 0; i < this.length; i++) {
      if (predicate(this[i])) {
        counter++;
      }
    }
    return counter;
  };
}
if (!Array.prototype.asNumbers) {
  Array.prototype.asNumbers = function () {
    return this.map((value) => parseInt(value)) as number[];
  };
}

if (!Array.prototype.groupBy) {
  Array.prototype.groupBy = function <T, U extends string | number>(
    keyGenerator: (arg: T) => U
  ): Record<U, T[]> {
    const groups = {} as Record<U, T[]>;

    for (const entry of this) {
      const key = keyGenerator(entry);
      if (groups[key] == undefined) {
        groups[key] = [];
      }
      groups[key].push(entry);
    }

    return groups;
  };
}

if (!Array.prototype.groupByToEntries) {
  Array.prototype.groupByToEntries = function <T, U extends string | number>(
    keyGenerator: (arg: T) => U
  ): [U, T[]][] {
    return Object.entries(this.groupBy(keyGenerator)) as [U, T[]][];
  };
}

if (!Array.prototype.pairwise) {
  Array.prototype.pairwise = function <T>(): [T, T][] {
    return this.map((_, index) => [this[index - 1], this[index]]).slice(1) as [
      T,
      T
    ][];
  };
}

if (!Array.prototype.toPairs) {
  Array.prototype.toPairs = function <T>(): [T, T | undefined][] {
    return this.map((_, index, set) =>
      index % 2 == 0
        ? ([set[index], set[index + 1]] as [T, T | undefined])
        : undefined
    ).filter((x) => x !== undefined);
  };
}

export class EarlyReturn<T> extends Error {
  constructor(public value: T) {
    super();
  }
}

if (!Array.prototype.abortable) {
  Array.prototype.abortable = function <T, U>(
    fn: (self: T[]) => U
  ): U | undefined {
    try {
      // Run inner call
      return fn(this);
    } catch (error) {
      // Capture early return value
      if (error instanceof EarlyReturn) {
        return error.value as U;
      }
      // Anything else is rethrown
      throw error;
    }
  };
}

if (!Array.prototype.abortableReduce) {
  Array.prototype.abortableReduce = function <T, U>(
    callbackfn: (
      previousValue: U,
      currentValue: T,
      currentIndex: number,
      array: T[]
    ) => U,
    initialValue: U
  ): U {
    return this.abortable((self) => {
      return self.reduce(callbackfn, initialValue);
    });
  };
}

if (!Array.prototype.abortableMap) {
  Array.prototype.abortableMap = function <T, U>(
    callbackfn: (value: T, index: number, array: T[]) => U
  ): U[] {
    return this.abortable((self) => {
      return self.map(callbackfn);
    }) as U[];
  };
}

/**
 * Extending array definitions with funky iterators :)
 */
interface Obliterated<T> {
  iterator: IterableIterator<T>;
  get: () => IntoInterator<T>;
  filter: (predicate: PredicateFunction<T>) => IterableIterator<T>;
  find: (predicate: PredicateFunction<T>) => T | undefined;
  map: <U>(predicate: MapFunction<T, U>) => IterableIterator<U>;
}

export type BfsStep<T> = {
  node: T;
  depth: number;
  parent?: BfsStep<T>;
};

export type DfsStep<T> = BfsStep<T>;

const obliterated = <T>(it: IntoInterator<T>) => {
  return {
    iterator: it,
    get: () => it,
    filter: (predicate: PredicateFunction<T>) => filter(it, predicate),
    find: (predicate: PredicateFunction<T>) => find(it, predicate),
    map: <U>(predicate: MapFunction<T, U>) => map(it, predicate)
  } as Obliterated<T>;
};

if (!Array.prototype.combinations) {
  Array.prototype.combinations = function <T>(size: number): Obliterated<T[]> {
    return obliterated(combinations<T>(this, size));
  };
}
if (!Array.prototype.permutations) {
  Array.prototype.permutations = function <T>(size: number): Obliterated<T[]> {
    return obliterated(permutations<T>(this, size));
  };
}

if (!Array.prototype.permutationsWithRepetition) {
  Array.prototype.permutationsWithRepetition = function <T>(
    size: number
  ): Obliterated<T[]> {
    function* permutationsWithRepetition<T>(
      items: T[],
      size: number
    ): Generator<T[]> {
      if (size === 0) {
        yield [];
        return;
      }
      for (const item of items) {
        for (const rest of permutationsWithRepetition(items, size - 1)) {
          yield [item, ...rest];
        }
      }
    }
    return obliterated(permutationsWithRepetition<T>(this, size));
  };
}

export const bfsPath = <T>(step: BfsStep<T>): T[] => {
  const path: T[] = [];
  for (let s: BfsStep<T> | undefined = step; s; s = s.parent) {
    path.push(s.node);
  }
  return path.reverse();
};

if (!Array.prototype.bfs) {
  Array.prototype.bfs = function <T>(
    getNeighbors: (node: T, depth: number) => Iterable<T>,
    hash?: (node: T) => string | number
  ): Obliterated<BfsStep<T>> {
    const key = hash ?? ((node: T) => node as unknown);

    function* bfs(starts: T[]): Generator<BfsStep<T>> {
      const visited = new Set<unknown>();
      const queue: BfsStep<T>[] = [];

      for (const start of starts) {
        const k = key(start);
        if (!visited.has(k)) {
          visited.add(k);
          queue.push({ node: start, depth: 0 });
        }
      }

      // Index pointer instead of shift(), which is O(n)
      for (let head = 0; head < queue.length; head++) {
        const step = queue[head];
        yield step;
        for (const next of getNeighbors(step.node, step.depth)) {
          const k = key(next);
          if (!visited.has(k)) {
            visited.add(k);
            queue.push({ node: next, depth: step.depth + 1, parent: step });
          }
        }
      }
    }

    return obliterated(bfs(this));
  };
}

if (!Array.prototype.dfs) {
  Array.prototype.dfs = function <T>(
    getNeighbors: (node: T, depth: number) => Iterable<T>,
    hash?: (node: T) => string | number
  ): Obliterated<DfsStep<T>> {
    const key = hash ?? ((node: T) => node as unknown);

    function* dfs(starts: T[]): Generator<DfsStep<T>> {
      const visited = new Set<unknown>();

      const stack: DfsStep<T>[] = starts
        .map((node) => ({ node, depth: 0 }))
        .reverse();

      while (stack.length > 0) {
        const step = stack.pop()!;
        const k = key(step.node);
        if (visited.has(k)) {
          continue;
        }
        visited.add(k);
        yield step;

        const neighbors = [...getNeighbors(step.node, step.depth)];
        for (let i = neighbors.length - 1; i >= 0; i--) {
          if (visited.has(key(neighbors[i]))) {
            continue;
          }
          stack.push({
            node: neighbors[i],
            depth: step.depth + 1,
            parent: step
          });
        }
      }
    }

    return obliterated(dfs(this));
  };
}

if (!Array.prototype.transpose) {
  Array.prototype.transpose = function <T>(): T {
    return this[0].map((_: T[], colIndex: number) =>
      this.map((row) => row[colIndex])
    ) as T;
  };
}

/**Only works for square arrays */
if (!Array.prototype.rotateClockwise) {
  Array.prototype.rotateClockwise = function <T>(): T {
    return (this as T[][]).transpose().map((row) => row.reverse()) as T;
  };
}

/**Only works for square arrays */
if (!Array.prototype.transpose) {
  Array.prototype.transpose = function <T>(): T {
    return this[0].map((_: T[], colIndex: number) =>
      this.map((row) => row[colIndex])
    ) as T;
  };
}

if (!Array.prototype.consoleLogItems) {
  Array.prototype.consoleLogItems = function <T>(message: null | string): T[] {
    if (message) {
      console.log(message);
    }
    return this.map((item) => {
      console.log(item);
      return item;
    });
  };
}

/**Only works for square arrays */
if (!Array.prototype.range) {
  Array.prototype.range = (start, end) => {
    const size = Math.max(start, end) - Math.min(start, end);
    const offset = Math.max(start, end) - size;
    return [...new Array(size)].map((_, index) => index + offset);
  };
}
