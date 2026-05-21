export class LegacyPaymentService {
  makePayment(amountInCents: number): void {
    console.log(`Processing legacy payment of ${amountInCents} cents`);
  }
}

export interface PaymentProcessor {
  pay(amountInDollars: number): void;
}

export class PaymentAdapter implements PaymentProcessor {
  constructor(private legacyPaymentService: LegacyPaymentService) {}

  pay(amountInDollars: number): void {
    this.legacyPaymentService.makePayment(amountInDollars * 100);
  }
}

export async function runAdapterExample(): Promise<void> {
  const legacyService = new LegacyPaymentService();
  const paymentAdapter = new PaymentAdapter(legacyService);

  console.log(
    "Calling a legacy cents-based API through a dollars-based adapter",
  );
  paymentAdapter.pay(49.99);
}
