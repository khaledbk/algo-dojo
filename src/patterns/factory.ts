export abstract class Vehicle {
  abstract create(): void;
}

export class Car extends Vehicle {
  create() {
    console.log("Car created");
  }
}

export class Motorcycle extends Vehicle {
  create() {
    console.log("Motorcycle created");
  }
}

export class VehicleFactory {
  static createVehicle(type: string): Vehicle {
    switch (type) {
      case "car":
        return new Car();
      case "motorcycle":
        return new Motorcycle();
      default:
        throw new Error("Unknown vehicle type");
    }
  }
}

export async function runFactoryExample(): Promise<void> {
  console.log("Creating a car via the factory");
  VehicleFactory.createVehicle("car").create();
  console.log("Creating a motorcycle via the factory");
  VehicleFactory.createVehicle("motorcycle").create();
}
