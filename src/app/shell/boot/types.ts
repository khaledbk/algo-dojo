export interface SplashClock {
  now(): number;
  sleep(ms: number): Promise<void>;
}

export interface SplashRenderer {
  render(frame: string): void;
  clear(): void;
}
