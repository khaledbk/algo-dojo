export class AuthService {
  login(): void {
    console.log("User authenticated");
  }
}

export class InventoryService {
  reserveItem(): void {
    console.log("Item reserved");
  }
}

export class PaymentService {
  charge(): void {
    console.log("Payment processed");
  }
}

export class OrderFacade {
  constructor(
    private authService: AuthService,
    private inventoryService: InventoryService,
    private paymentService: PaymentService,
  ) {}

  placeOrder(): void {
    this.authService.login();
    this.inventoryService.reserveItem();
    this.paymentService.charge();
    console.log("Order placed successfully");
  }
}

export async function runFacadeExample(): Promise<void> {
  const orderFacade = new OrderFacade(
    new AuthService(),
    new InventoryService(),
    new PaymentService(),
  );

  console.log("Placing an order through one simple facade call");
  orderFacade.placeOrder();
}
