export class Stack<T> {
  private readonly items: T[] = [];

  public push(value: T): void {
    this.items.push(value);
  }

  public pop(): T | undefined {
    return this.items.pop();
  }

  public peek(): T | undefined {
    return this.items[this.items.length - 1];
  }

  public values(): T[] {
    return [...this.items];
  }
}
