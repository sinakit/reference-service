# Purchasing Module — Frontend Integration Guide

## Table of Contents

1. [Overview](#overview)
2. [Data Models](#data-models)
3. [Status Reference](#status-reference)
4. [API Reference](#api-reference)
5. [Integration Flows](#integration-flows)
6. [Business Rules](#business-rules)

---

## Overview

The purchasing module handles **franchise purchasing from HQ**. Franchise stores buy from HQ using the standard purchase order flow. This is separate from stock transfers, which are for internal company movements only.

| Direction          | Mechanism                        |
| ------------------ | -------------------------------- |
| HQ → Branch        | Stock Transfer                   |
| HQ → Warehouse     | Stock Transfer                   |
| Warehouse → Branch | Stock Transfer                   |
| **HQ → Franchise** | **Purchase Order (this module)** |

All endpoints require:

```
Authorization: Bearer <token>
```

**Success response envelope:**

```json
{ "data": ..., "success": true }
```

---

## Data Models

### PurchaseOrder

```ts
{
  id: number
  code: string                  // auto-generated, e.g. "PO-20260425-123456"
  supplierId: number            // HQ supplier ID
  storeId: number               // franchise receiving store ID
  createdById: number
  purchaseStatus: PurchaseStatus
  orderedAt: Date | null        // set when franchise confirms the order
  approvedAt: Date | null       // set when HQ approves
  shippedAt: Date | null        // set when HQ marks as shipped
  subtotal: number
  discountAmount: number
  taxAmount: number
  totalAmount: number
  note: string | null
  items: PurchaseOrderItem[]
  status: "ACTIVE" | "INACTIVE"
  createdAt: Date
  updatedAt: Date
}
```

### PurchaseOrderItem

```ts
{
  id: number;
  variantId: number;
  qtyOrdered: number;
  unitCost: number;
  discountAmount: number;
  taxAmount: number;
  lineTotal: number;
  note: string | null;
}
```

### PurchaseOrderPayment

```ts
{
  id: number;
  purchaseOrderId: number;
  paymentMethodId: number | null;
  amount: number;
  referenceNo: string | null; // e.g. bank transaction number
  paidAt: Date;
  note: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}
```

### GoodsReceipt

```ts
{
  id: number
  code: string                  // auto-generated, e.g. "GR-20260425-123456"
  purchaseOrderId: number
  storeId: number
  receivedById: number
  receiptStatus: ReceiptStatus
  receivedAt: Date | null       // set when receipt is completed
  note: string | null
  items: GoodsReceiptItem[]
  status: "ACTIVE" | "INACTIVE"
  createdAt: Date
  updatedAt: Date
}
```

### GoodsReceiptItem

```ts
{
  id: number;
  purchaseOrderItemId: number;
  variantId: number;
  qtyReceived: number;
  unitCost: number;
  note: string | null;
}
```

### Supplier

```ts
{
  id: number;
  code: string;
  name: string;
  phone: string | null;
  email: string | null;
  contactPerson: string | null;
  address: string | null;
  taxNumber: string | null;
  note: string | null;
  storeId: number | null; // if set, links to HQ store for automatic inventory deduction
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}
```

---

## Status Reference

### PurchaseStatus

| Value                | Who sets it             | Meaning                                  |
| -------------------- | ----------------------- | ---------------------------------------- |
| `DRAFT`              | System (on create)      | Franchise is editing the order           |
| `CONFIRMED`          | Franchise (`/confirm`)  | Franchise submitted to HQ for review     |
| `APPROVED`           | HQ (`/approve`)         | HQ accepted the order                    |
| `SHIPPED`            | HQ (`/ship`)            | HQ has dispatched the goods              |
| `PARTIALLY_RECEIVED` | System (on GR complete) | Franchise received some items            |
| `RECEIVED`           | System (on GR complete) | Franchise received all items             |
| `REJECTED`           | HQ (`/reject`)          | HQ rejected the order                    |
| `CANCELLED`          | Actor (`/cancel`)       | Order cancelled (allowed up to APPROVED) |

**Status transition diagram:**

```
DRAFT
  └─► CONFIRMED  (franchise confirms)
        ├─► APPROVED   (HQ approves)
        │     ├─► SHIPPED   (HQ ships)
        │     │     ├─► PARTIALLY_RECEIVED  (first goods receipt completed)
        │     │     │     └─► RECEIVED  (all items received)
        │     │     └─► RECEIVED
        │     └─► CANCELLED  (cancelled after approval)
        ├─► REJECTED   (HQ rejects)
        └─► CANCELLED  (cancelled before approval)
```

> Cancel is **blocked** once the order is in `SHIPPED`, `PARTIALLY_RECEIVED`, or `RECEIVED` status.

### ReceiptStatus

| Value       | Meaning                                      |
| ----------- | -------------------------------------------- |
| `DRAFT`     | Created, items entered but not yet completed |
| `COMPLETED` | Goods received, inventory updated            |
| `CANCELLED` | Receipt cancelled (only allowed in DRAFT)    |

---

## API Reference

### Purchase Orders

#### `GET /purchase-orders`

List purchase orders. Both query params are optional.

| Query param  | Type   | Description                                |
| ------------ | ------ | ------------------------------------------ |
| `storeId`    | number | Filter by receiving store (franchise view) |
| `supplierId` | number | Filter by supplier (HQ view)               |

**Response:** paginated list of `PurchaseOrder`

---

#### `GET /purchase-orders/:id`

Get a single purchase order with all items.

---

#### `POST /purchase-orders`

Create a new purchase order (franchise creates to HQ).

```json
{
  "supplierId": 1,
  "storeId": 3,
  "createdById": 7,
  "discountAmount": 0,
  "taxAmount": 0,
  "note": "Monthly order",
  "items": [
    {
      "variantId": 12,
      "qtyOrdered": 50,
      "unitCost": 18.5,
      "discountAmount": 0,
      "taxAmount": 0,
      "note": null
    }
  ]
}
```

**Response:** created `PurchaseOrder` with `purchaseStatus: "DRAFT"`

---

#### `PATCH /purchase-orders/:id`

Update a purchase order. **Only allowed in `DRAFT` status.**

All fields are optional. If `items` is provided it fully replaces the existing item list.

```json
{
  "note": "Updated note",
  "items": [{ "variantId": 12, "qtyOrdered": 60, "unitCost": 18.5 }]
}
```

---

#### `PATCH /purchase-orders/:id/confirm`

**Franchise action.** Submit the order to HQ for review.

- Allowed when: `DRAFT`
- Sets `orderedAt` to current timestamp
- Transitions to: `CONFIRMED`

No request body required.

---

#### `PATCH /purchase-orders/:id/approve`

**HQ action.** Approve the franchise order.

- Allowed when: `CONFIRMED`
- Sets `approvedAt` to current timestamp
- Transitions to: `APPROVED`

No request body required.

---

#### `PATCH /purchase-orders/:id/ship`

**HQ action.** Mark goods as dispatched.

- Allowed when: `APPROVED`
- Sets `shippedAt` to current timestamp
- Transitions to: `SHIPPED`

No request body required.

---

#### `PATCH /purchase-orders/:id/reject`

**HQ action.** Reject the franchise order.

- Allowed when: `CONFIRMED`
- Transitions to: `REJECTED`

No request body required.

---

#### `PATCH /purchase-orders/:id/cancel`

Cancel the order.

- Allowed when: `DRAFT`, `CONFIRMED`, `APPROVED`
- Blocked after `SHIPPED`
- Transitions to: `CANCELLED`

No request body required.

---

### Purchase Order Errors

| Error key                    | HTTP | Trigger                                                  |
| ---------------------------- | ---- | -------------------------------------------------------- |
| `PurchaseOrderNotFound`      | 404  | PO does not exist                                        |
| `PurchaseOrderNotDraft`      | 400  | Trying to update a non-DRAFT PO                          |
| `PurchaseOrderNotConfirmed`  | 400  | Approving/rejecting a non-CONFIRMED PO                   |
| `PurchaseOrderNotApproved`   | 400  | Shipping a non-APPROVED PO                               |
| `PurchaseOrderCannotCancel`  | 400  | Cancelling after SHIPPED                                 |
| `PurchaseOrderCannotReject`  | 400  | Rejecting when not CONFIRMED                             |
| `PurchaseOrderCannotReceive` | 400  | Creating GR when PO is DRAFT/REJECTED/CANCELLED/RECEIVED |

---

### Payments

#### `GET /purchase-orders/:id/payments`

List all payment records for a purchase order.

**Response:**

```json
{
  "data": [
    {
      "id": 1,
      "purchaseOrderId": 5,
      "paymentMethodId": 2,
      "amount": 500.0,
      "referenceNo": "TXN-20260425-001",
      "paidAt": "2026-04-25T09:00:00.000Z",
      "note": "First instalment"
    }
  ],
  "success": true
}
```

---

#### `POST /purchase-orders/:id/payments`

Record a payment against a purchase order.

```json
{
  "amount": 500.0,
  "paymentMethodId": 2,
  "referenceNo": "TXN-20260425-001",
  "paidAt": "2026-04-25T09:00:00.000Z",
  "note": "First instalment"
}
```

| Field             | Required | Description                                    |
| ----------------- | -------- | ---------------------------------------------- |
| `amount`          | Yes      | Payment amount (min 0.01)                      |
| `paymentMethodId` | No       | ID of the payment method used                  |
| `referenceNo`     | No       | External reference or transaction number       |
| `paidAt`          | No       | ISO 8601 datetime (defaults to now if omitted) |
| `note`            | No       | Free text note                                 |

> **Note:** `paidAmount` and `dueAmount` are not stored on the purchase order. Compute them on the frontend:
>
> ```
> paidAmount = SUM(payments.amount)
> dueAmount  = totalAmount - paidAmount
> ```

---

### Goods Receipts

#### `GET /goods-receipts`

List goods receipts. Optional query param: `purchaseOrderId`

---

#### `GET /goods-receipts/:id`

Get a single goods receipt with items.

---

#### `POST /goods-receipts`

Create a goods receipt against a purchase order.

**PO must be in `CONFIRMED`, `APPROVED`, `SHIPPED`, or `PARTIALLY_RECEIVED` status.**

```json
{
  "purchaseOrderId": 5,
  "storeId": 3,
  "receivedById": 7,
  "note": "Received at warehouse door",
  "items": [
    {
      "purchaseOrderItemId": 11,
      "variantId": 12,
      "qtyReceived": 30,
      "unitCost": 18.5,
      "note": null
    }
  ]
}
```

**Response:** created `GoodsReceipt` with `receiptStatus: "DRAFT"`

> One purchase order can have **multiple goods receipts** over time (partial deliveries).

---

#### `PATCH /goods-receipts/:id/complete`

Complete the goods receipt. **Triggers inventory update.**

- Allowed when: `DRAFT`
- Validates that received quantities do not exceed remaining ordered quantities
- Inside a single DB transaction:
  1. Marks receipt as `COMPLETED`, sets `receivedAt`
  2. Increases franchise store inventory (`PURCHASE_IN` stock movement)
  3. If the supplier has a linked `storeId` (HQ store): deducts HQ inventory (`WHOLESALE_OUT` stock movement)
  4. Updates `costPrice` on each product variant to the received `unitCost`
  5. Recomputes PO status:
     - All items fully received → `RECEIVED`
     - Some items received → `PARTIALLY_RECEIVED`
     - Otherwise → PO status unchanged

No request body required.

---

#### `PATCH /goods-receipts/:id/cancel`

Cancel a goods receipt. **Only allowed in `DRAFT` status.**

---

### Goods Receipt Errors

| Error key                    | HTTP | Trigger                                           |
| ---------------------------- | ---- | ------------------------------------------------- |
| `GoodsReceiptNotFound`       | 404  | GR does not exist                                 |
| `GoodsReceiptNotDraft`       | 400  | Completing/cancelling a non-DRAFT GR              |
| `GoodsReceiptCannotCancel`   | 400  | Cancelling a completed GR                         |
| `GoodsReceiptQtyExceeded`    | 400  | Received qty exceeds remaining ordered qty        |
| `PurchaseOrderCannotReceive` | 400  | PO is in a status that does not allow GR creation |

---

## Integration Flows

---

### Flow 1 — Franchise Creates and Submits an Order

**Step 1 — Create the order (DRAFT)**

```
POST /purchase-orders
```

Franchise fills in:

- `supplierId` — the HQ supplier record
- `storeId` — their own franchise store
- `items` — variant IDs, quantities, and unit costs

**Step 2 — Review and edit while in DRAFT**

```
PATCH /purchase-orders/:id
```

Franchise can update items, quantities, and prices freely while status is `DRAFT`.

**Step 3 — Submit to HQ**

```
PATCH /purchase-orders/:id/confirm
```

Status becomes `CONFIRMED`. HQ can now see the order.

---

### Flow 2 — HQ Reviews and Processes the Order

**Step 4 — HQ approves**

```
PATCH /purchase-orders/:id/approve
```

Status becomes `APPROVED`.

**Step 4 (alt) — HQ rejects**

```
PATCH /purchase-orders/:id/reject
```

Status becomes `REJECTED`. Flow ends here.

**Step 5 — HQ ships goods**

```
PATCH /purchase-orders/:id/ship
```

Status becomes `SHIPPED`. Goods are on the way.

---

### Flow 3 — Franchise Receives Goods

**Step 6 — Create a goods receipt**

```
POST /goods-receipts
```

Franchise enters:

- `purchaseOrderId`
- `items` — which variants arrived, how many, and at what cost

Quantities received per item cannot exceed quantities ordered. If only some items arrive, create a partial receipt — you can create more receipts later against the same PO.

**Step 7 — Complete the receipt**

```
PATCH /goods-receipts/:id/complete
```

On completion:

- Franchise inventory increases
- HQ inventory decreases (if supplier is linked to an HQ store)
- PO status updates to `PARTIALLY_RECEIVED` or `RECEIVED`

---

### Flow 4 — Track Payment

Record one or more payments against the PO:

```
POST /purchase-orders/:id/payments
```

Retrieve all payment records:

```
GET /purchase-orders/:id/payments
```

Compute balance on the frontend:

```
paidAmount = SUM(payments.amount)
dueAmount  = totalAmount - paidAmount
```

---

### Flow 5 — Cancel an Order

Franchise (or HQ) can cancel at any point **before** the order is shipped:

```
PATCH /purchase-orders/:id/cancel
```

| Current status       | Cancel allowed            |
| -------------------- | ------------------------- |
| `DRAFT`              | Yes                       |
| `CONFIRMED`          | Yes                       |
| `APPROVED`           | Yes                       |
| `SHIPPED`            | **No**                    |
| `PARTIALLY_RECEIVED` | **No**                    |
| `RECEIVED`           | **No**                    |
| `REJECTED`           | **No** (already terminal) |

---

### Flow 6 — HQ Views All Incoming Orders

HQ can filter purchase orders by their own supplier ID:

```
GET /purchase-orders?supplierId=1
```

Franchise can filter by their own store:

```
GET /purchase-orders?storeId=3
```

Both params can be combined.

---

## Business Rules

1. Franchise stores must use purchase orders to buy from HQ — **not** stock transfers.
2. Stock transfers are reserved for: HQ → Branch, HQ → Warehouse, Warehouse → Branch.
3. A goods receipt can only be created when the PO is in `CONFIRMED`, `APPROVED`, `SHIPPED`, or `PARTIALLY_RECEIVED` status.
4. Inventory is updated **only** when a goods receipt is completed — not on creation.
5. All steps in `complete` (inventory update, stock movements, PO status recompute) run in a **single DB transaction** — they either all succeed or all roll back.
6. Received quantity per item cannot exceed ordered quantity across all receipts for that PO.
7. HQ inventory deduction is automatic when the supplier record has a `storeId` set. If the supplier has no `storeId`, only franchise inventory is updated.
8. Payments are tracked as separate records. There is no `paidAmount` column on the PO — always sum from the payments list.
9. `REJECTED` and `CANCELLED` are distinct statuses — HQ rejecting ≠ actor cancelling.
