export interface PaymentStrategy {
  pay(amount: number): void;
}

export class CreditCardPayment implements PaymentStrategy {
  pay(amount: number): void {
    console.log(`Paid $${amount} with credit card`);
  }
}

export class PaypalPayment implements PaymentStrategy {
  pay(amount: number): void {
    console.log(`Paid $${amount} with PayPal`);
  }
}

export class Checkout {
  constructor(private paymentStrategy: PaymentStrategy) {}

  setPaymentStrategy(paymentStrategy: PaymentStrategy): void {
    this.paymentStrategy = paymentStrategy;
  }

  processPayment(amount: number): void {
    this.paymentStrategy.pay(amount);
  }
}

export async function runStrategyExample(): Promise<void> {
  const checkout = new Checkout(new CreditCardPayment());

  console.log("Using credit card strategy");
  checkout.processPayment(85);

  console.log("Switching to PayPal strategy");
  checkout.setPaymentStrategy(new PaypalPayment());
  checkout.processPayment(85);
}
