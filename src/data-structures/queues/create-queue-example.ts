import { Queue } from "@/data-structures/queues/queue";

export type QueueExample = {
  enqueuedValues: number[];
  dequeuedValues: number[];
  remainingValues: number[];
  frontValue: number | undefined;
};

export const createQueueExample = (size: number): QueueExample => {
  const queue = new Queue<number>();

  for (let value = 1; value <= size; value += 1) {
    queue.enqueue(value);
  }

  const dequeuedValues: number[] = [];
  const dequeueCount = Math.max(1, Math.floor(size / 3));

  for (let count = 0; count < dequeueCount; count += 1) {
    const value = queue.dequeue();
    if (value !== undefined) {
      dequeuedValues.push(value);
    }
  }

  return {
    enqueuedValues: Array.from({ length: size }, (_, index) => index + 1),
    dequeuedValues,
    remainingValues: queue.values(),
    frontValue: queue.peek(),
  };
};
