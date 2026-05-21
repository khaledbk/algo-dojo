export abstract class DataExporter {
  export(): void {
    this.readData();
    this.transformData();
    this.writeData();
  }

  protected abstract readData(): void;
  protected abstract transformData(): void;
  protected abstract writeData(): void;
}

export class CsvExporter extends DataExporter {
  protected readData(): void {
    console.log("Reading CSV data");
  }

  protected transformData(): void {
    console.log("Transforming CSV data");
  }

  protected writeData(): void {
    console.log("Writing CSV output");
  }
}

export async function runTemplateMethodExample(): Promise<void> {
  const exporter = new CsvExporter();

  console.log("Running the fixed export algorithm");
  exporter.export();
}
