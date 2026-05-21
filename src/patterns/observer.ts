import { wait } from "@/app/shell/runtime";

interface Observer {
  update(temperature: number, humidity: number): void;
}

export class WeatherStation {
  private observers: Observer[] = [];
  private temperature: number = 0;
  private humidity: number = 0;

  public addObserver(observer: Observer): void {
    this.observers.push(observer);
  }

  public removeObserver(observer: Observer): void {
    const index = this.observers.indexOf(observer);
    if (index > -1) {
      this.observers.splice(index, 1);
    }
  }

  public setWeather(temperature: number, humidity: number): void {
    this.temperature = temperature;
    this.humidity = humidity;
    this.notifyObservers();
  }

  private notifyObservers(): void {
    for (const observer of this.observers) {
      observer.update(this.temperature, this.humidity);
    }
  }
}

export class Display implements Observer {
  private name: string;

  constructor(name: string) {
    this.name = name;
  }

  update(temperature: number, humidity: number): void {
    console.log(
      `${this.name} Display: Temp: ${temperature}, Humidity: ${humidity}`,
    );
  }
}

export async function runObserverExample(): Promise<void> {
  const weatherStation = new WeatherStation();
  const display1 = new Display("Living Room");
  const display2 = new Display("Office");

  weatherStation.addObserver(display1);
  weatherStation.addObserver(display2);

  console.log("Publishing first weather update");
  weatherStation.setWeather(25, 70);

  await wait(1000);

  console.log("Publishing second weather update");
  weatherStation.setWeather(19, 58);
}
