import { Queue } from "@/data-structures/queues/queue";

export const benchmarkQueueOperations = (size: number): void => {
  const queue = new Queue<number>();
  for (let value = 0; value < size; value += 1) {
    queue.enqueue(value);
  }
  for (let value = 0; value < size; value += 1) {
    queue.dequeue();
  }
};
