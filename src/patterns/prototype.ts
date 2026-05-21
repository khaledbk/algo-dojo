export class ResumeTemplate {
  constructor(
    public name: string,
    public role: string,
    public skills: string[],
  ) {}

  clone(): ResumeTemplate {
    return new ResumeTemplate(this.name, this.role, [...this.skills]);
  }
}

export async function runPrototypeExample(): Promise<void> {
  const baseResume = new ResumeTemplate(
    "Khaled",
    "Senior Full-Stack Developer",
    ["TypeScript", "Go"],
  );
  const clonedResume = baseResume.clone();

  clonedResume.skills.push("NestJS");

  console.log("Original template:", baseResume);
  console.log("Cloned copy with extra skill:", clonedResume);
}
