export class Queue<T> {
  private readonly items: T[] = [];
  private headIndex = 0;

  public enqueue(value: T): void {
    this.items.push(value);
  }

  public dequeue(): T | undefined {
    if (this.headIndex >= this.items.length) {
      return undefined;
    }
    const value = this.items[this.headIndex];
    this.headIndex += 1;
    if (this.headIndex > 32 && this.headIndex * 2 > this.items.length) {
      this.items.splice(0, this.headIndex);
      this.headIndex = 0;
    }
    return value;
  }

  public peek(): T | undefined {
    return this.items[this.headIndex];
  }

  public values(): T[] {
    return this.items.slice(this.headIndex);
  }
}
