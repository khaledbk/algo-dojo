// Generic, non-invasive instrumentation for the playground algorithms.
//
// The sort/ and search/ files stay textbook-pure: they take an array, return
// an array (or index), and mutate the array in place when needed. They do NOT
// know about observers, snapshots, or timers.
//
// `instrument(fn, input)` (or `instrument2(fn, values, target)`) wraps a pure
// call: when the input is a number array it is replaced with a Proxy that
// records every read / write and snapshots the array on every write. The
// wall-clock duration is measured. The result is returned alongside metrics.
//
// This keeps Layer A (the algorithms) free of cross-cutting concerns and
// makes adding a new algorithm a one-file change — no observer threading.

type ArrayOpKind = "read" | "write";

type ArrayOp = {
  kind: ArrayOpKind;
  index: number;
  value: number;
  /** Previous value at `index` for writes; identical to `value` for reads. */
  previous: number;
};

type RunMetrics = {
  /** Wall-clock duration of `fn(input)` in milliseconds. */
  elapsedMs: number;
  /** Total number of indexed reads on the proxied array. */
  reads: number;
  /** Total number of indexed writes on the proxied array. */
  writes: number;
  /** Snapshot of the array taken after every write. */
  snapshots: number[][];
  /** Per-operation log, one entry per indexed read or write, in order. */
  ops: ArrayOp[];
  /** Human-readable event strings, one per snapshot — derived from ops. */
  events: string[];
};

type Instrumented<R> = {
  result: R;
  metrics: RunMetrics;
};

const createMetrics = (): RunMetrics => ({
  elapsedMs: 0,
  reads: 0,
  writes: 0,
  snapshots: [],
  ops: [],
  events: [],
});

const isIndexProperty = (prop: PropertyKey): prop is string => {
  return typeof prop === "string" && /^\d+$/.test(prop);
};

/**
 * Wrap a number array with a Proxy that records reads, writes, and snapshots.
 * The pure algorithm gets the proxy as if it were a normal array — every
 * `arr[i]` read and `arr[i] = v` write flows through the traps transparently.
 */
const observeArray = (source: number[], metrics: RunMetrics): number[] => {
  const inner: number[] = [...source];

  return new Proxy(inner, {
    get(target, prop, receiver) {
      if (isIndexProperty(prop)) {
        const index = Number(prop);
        const value = target[index];
        metrics.reads += 1;
        metrics.ops.push({ kind: "read", index, value, previous: value });
      }
      return Reflect.get(target, prop, receiver);
    },
    set(target, prop, value, receiver) {
      if (isIndexProperty(prop) && typeof value === "number") {
        const index = Number(prop);
        const previous = target[index];
        metrics.writes += 1;
        const ok = Reflect.set(target, prop, value, receiver);
        metrics.ops.push({ kind: "write", index, value, previous });
        metrics.snapshots.push([...target]);
        metrics.events.push(
          `Wrote ${value} at index ${index} (was ${previous}).`,
        );
        return ok;
      }
      return Reflect.set(target, prop, value, receiver);
    },
  });
};

/**
 * Run a pure function with full instrumentation. When the input is a number
 * array it is wrapped in an observing Proxy so the function's natural
 * mutations become snapshots automatically.
 */
export const instrument = <I, O>(
  fn: (input: I) => O,
  input: I,
): Instrumented<O> => {
  const metrics = createMetrics();
  const observable = Array.isArray(input)
    ? (observeArray(input as unknown as number[], metrics) as unknown as I)
    : input;

  const start = performance.now();
  const result = fn(observable);
  metrics.elapsedMs = performance.now() - start;

  return { result, metrics };
};

/**
 * Two-argument variant for search-style functions: `fn(values, target)`.
 * Only `values` is observed; `target` is passed through.
 */
export const instrument2 = <V, T, O>(
  fn: (values: V, target: T) => O,
  values: V,
  target: T,
): Instrumented<O> => {
  const metrics = createMetrics();
  const observable = Array.isArray(values)
    ? (observeArray(values as unknown as number[], metrics) as unknown as V)
    : values;

  const start = performance.now();
  const result = fn(observable, target);
  metrics.elapsedMs = performance.now() - start;

  return { result, metrics };
};
