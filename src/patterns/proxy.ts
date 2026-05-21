export interface FileAccess {
  open(): void;
}

export class RealFile implements FileAccess {
  constructor(private filename: string) {}

  open(): void {
    console.log(`Opening file: ${this.filename}`);
  }
}

export class FileProxy implements FileAccess {
  constructor(
    private realFile: RealFile,
    private hasAccess: boolean,
  ) {}

  open(): void {
    if (!this.hasAccess) {
      throw new Error("Access denied");
    }

    this.realFile.open();
  }
}

export async function runProxyExample(): Promise<void> {
  const allowedFile = new FileProxy(new RealFile("patterns.pdf"), true);
  const blockedFile = new FileProxy(new RealFile("secret.pdf"), false);

  console.log("Allowed request:");
  allowedFile.open();

  console.log("Blocked request:");
  try {
    blockedFile.open();
  } catch (error) {
    if (error instanceof Error) {
      console.log(error.message);
    }
  }
}
