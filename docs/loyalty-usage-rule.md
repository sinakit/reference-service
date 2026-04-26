## Loyalty Point Usage Rule

### Earn points

Customer earns points only when the event is finalized.

#### Recommended triggers

- successful registration
- successful referral registration
- completed sale / completed order

### Do not earn points on

- draft sale
- pending sale
- cancelled sale
- unpaid / incomplete order

---

### Use / redeem points

Customer can use points during a new checkout / payment flow.

#### Conditions

- customer has enough available points
- redemption matches configured rule/package
- points are deducted only when the sale/order is completed

---

### Safe business rule

- purchase-based points are granted only after `saleStatus = COMPLETED`
- redeemed points are deducted only when the new sale/order is completed

This avoids incorrect points caused by:

- cancelled orders
- incomplete checkout
- failed payment
