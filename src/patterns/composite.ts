export interface FileSystemItem {
  show(indent?: string): void;
}

export class FileLeaf implements FileSystemItem {
  constructor(private name: string) {}

  show(indent: string = ""): void {
    console.log(`${indent}- ${this.name}`);
  }
}

export class FolderComposite implements FileSystemItem {
  private children: FileSystemItem[] = [];

  constructor(private name: string) {}

  add(item: FileSystemItem): void {
    this.children.push(item);
  }

  show(indent: string = ""): void {
    console.log(`${indent}+ ${this.name}`);
    for (const child of this.children) {
      child.show(`${indent}  `);
    }
  }
}

export async function runCompositeExample(): Promise<void> {
  const rootFolder = new FolderComposite("root");
  const documentsFolder = new FolderComposite("documents");
  const notesFile = new FileLeaf("notes.txt");
  const resumeFile = new FileLeaf("resume.pdf");

  documentsFolder.add(notesFile);
  documentsFolder.add(resumeFile);
  rootFolder.add(documentsFolder);
  rootFolder.add(new FileLeaf("todo.md"));

  console.log("Folder tree:");
  rootFolder.show();
}
