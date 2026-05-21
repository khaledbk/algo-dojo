export interface Coffee {
  cost(): number;
  description(): string;
}

export class SimpleCoffee implements Coffee {
  cost(): number {
    return 3;
  }

  description(): string {
    return "Simple coffee";
  }
}

export abstract class CoffeeDecorator implements Coffee {
  constructor(protected coffee: Coffee) {}

  abstract cost(): number;
  abstract description(): string;
}

export class MilkDecorator extends CoffeeDecorator {
  cost(): number {
    return this.coffee.cost() + 1;
  }

  description(): string {
    return `${this.coffee.description()}, milk`;
  }
}

export class SugarDecorator extends CoffeeDecorator {
  cost(): number {
    return this.coffee.cost() + 0.5;
  }

  description(): string {
    return `${this.coffee.description()}, sugar`;
  }
}

export async function runDecoratorExample(): Promise<void> {
  const coffee = new SugarDecorator(new MilkDecorator(new SimpleCoffee()));

  console.log("Decorated order:", coffee.description());
  console.log("Total cost:", coffee.cost());
}
