export class Singleton {
  private static instance: Singleton;

  private constructor() {}

  public static getInstance(): Singleton {
    if (!Singleton.instance) {
      Singleton.instance = new Singleton();
    }
    return Singleton.instance;
  }

  public someBusinessLogic() {
    console.log("Singleton instance executing business logic");
  }
}

export async function runSingletonExample(): Promise<void> {
  const instance1 = Singleton.getInstance();
  const instance2 = Singleton.getInstance();

  console.log("First instance acquired");
  console.log("Second instance acquired");
  console.log("Same instance:", instance1 === instance2);
  instance1.someBusinessLogic();
}
