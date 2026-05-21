// Ambient type declarations for the `drawille` package (no @types/drawille on npm).
// Covers the subset we use: Canvas with set/unset/clear/frame.

declare module "drawille" {
  export default class Canvas {
    constructor(width: number, height: number);
    readonly width: number;
    readonly height: number;
    set(x: number, y: number): void;
    unset(x: number, y: number): void;
    toggle(x: number, y: number): void;
    clear(): void;
    frame(delimiter?: string): string;
  }
}
