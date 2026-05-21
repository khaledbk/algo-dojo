export interface Command {
  execute(): void;
}

export class Light {
  turnOn(): void {
    console.log("Light is on");
  }

  turnOff(): void {
    console.log("Light is off");
  }
}

export class TurnOnLightCommand implements Command {
  constructor(private light: Light) {}

  execute(): void {
    this.light.turnOn();
  }
}

export class TurnOffLightCommand implements Command {
  constructor(private light: Light) {}

  execute(): void {
    this.light.turnOff();
  }
}

export class RemoteControl {
  submit(command: Command): void {
    command.execute();
  }
}

export async function runCommandExample(): Promise<void> {
  const light = new Light();
  const remoteControl = new RemoteControl();

  console.log("Submitting the turn-on command");
  remoteControl.submit(new TurnOnLightCommand(light));

  console.log("Submitting the turn-off command");
  remoteControl.submit(new TurnOffLightCommand(light));
}
