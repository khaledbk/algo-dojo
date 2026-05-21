export class Computer {
  public cpu?: string;
  public ram?: string;
  public storage?: string;

  describe(): void {
    console.log(
      `Computer: CPU=${this.cpu}, RAM=${this.ram}, Storage=${this.storage}`,
    );
  }
}

export class ComputerBuilder {
  private computer: Computer = new Computer();

  setCpu(cpu: string): ComputerBuilder {
    this.computer.cpu = cpu;
    return this;
  }

  setRam(ram: string): ComputerBuilder {
    this.computer.ram = ram;
    return this;
  }

  setStorage(storage: string): ComputerBuilder {
    this.computer.storage = storage;
    return this;
  }

  build(): Computer {
    return this.computer;
  }
}

export async function runBuilderExample(): Promise<void> {
  const computer = new ComputerBuilder()
    .setCpu("Apple M3 Pro")
    .setRam("36GB")
    .setStorage("1TB SSD")
    .build();

  console.log("Computer built step by step");
  computer.describe();
}
