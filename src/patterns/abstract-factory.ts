export interface Button {
  render(): void;
}

export interface Checkbox {
  render(): void;
}

export class LightButton implements Button {
  render(): void {
    console.log("Rendering light button");
  }
}

export class DarkButton implements Button {
  render(): void {
    console.log("Rendering dark button");
  }
}

export class LightCheckbox implements Checkbox {
  render(): void {
    console.log("Rendering light checkbox");
  }
}

export class DarkCheckbox implements Checkbox {
  render(): void {
    console.log("Rendering dark checkbox");
  }
}

export interface ThemeFactory {
  createButton(): Button;
  createCheckbox(): Checkbox;
}

export class LightThemeFactory implements ThemeFactory {
  createButton(): Button {
    return new LightButton();
  }

  createCheckbox(): Checkbox {
    return new LightCheckbox();
  }
}

export class DarkThemeFactory implements ThemeFactory {
  createButton(): Button {
    return new DarkButton();
  }

  createCheckbox(): Checkbox {
    return new DarkCheckbox();
  }
}

export async function runAbstractFactoryExample(): Promise<void> {
  console.log("Building UI components with the light theme factory");
  const lightFactory = new LightThemeFactory();
  lightFactory.createButton().render();
  lightFactory.createCheckbox().render();

  console.log("Building UI components with the dark theme factory");
  const darkFactory = new DarkThemeFactory();
  darkFactory.createButton().render();
  darkFactory.createCheckbox().render();
}
