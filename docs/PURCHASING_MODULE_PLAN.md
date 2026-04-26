# Purchasing Module — Implementation Plan

## Scope

| Layer        | Files                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------ |
| Entities     | `supplier`, `purchase_order`, `purchase_order_item`, `goods_receipt`, `goods_receipt_item` |
| Repositories | one per entity (same pattern as existing repos)                                            |
| API          | `suppliers/`, `purchase-orders/`, `goods-receipts/` under `src/api/`                       |

---

## New Enums

### `PurchaseStatus` (added to `src/common/types/enum.ts`)

```
DRAFT
CONFIRMED
PARTIALLY_RECEIVED
RECEIVED
CANCELLED
```

### `ReceiptStatus` (added to `src/common/types/enum.ts`)

```
DRAFT
COMPLETED
CANCELLED
```

### `StockMovementType` — new value added

```
PURCHASE_IN   // stock received from a purchase goods receipt
```

---

## Entity Design

### `SupplierEntity` → table `suppliers`

| Column                            | Type               | Notes                                                                  |
| --------------------------------- | ------------------ | ---------------------------------------------------------------------- |
| id                                | int PK             | from BaseEntity                                                        |
| status                            | enum EntityStatus  | from BaseEntity                                                        |
| createdAt / updatedAt / deletedAt | timestamptz        | from BaseEntity                                                        |
| code                              | varchar UK         | manually entered by staff; must be unique (may match external systems) |
| name                              | varchar            |                                                                        |
| phone                             | varchar (nullable) |                                                                        |
| email                             | varchar (nullable) |                                                                        |
| contactPerson                     | varchar (nullable) |                                                                        |
| address                           | varchar (nullable) |                                                                        |
| taxNumber                         | varchar (nullable) |                                                                        |
| note                              | varchar (nullable) |                                                                        |

---

### `PurchaseOrderEntity` → table `purchase_orders`

| Column         | Type                   | Notes                                    |
| -------------- | ---------------------- | ---------------------------------------- |
| id             | int PK                 |                                          |
| code           | varchar UK             | auto-generated e.g. `PO-20260421-123456` |
| supplierId     | int FK → suppliers     |                                          |
| storeId        | int FK → stores        | target store receiving the goods         |
| createdById    | int FK → users         |                                          |
| purchaseStatus | enum PurchaseStatus    | default `DRAFT`                          |
| orderedAt      | timestamptz (nullable) | set when confirmed                       |
| subtotal       | decimal(18,4)          |                                          |
| discountAmount | decimal(18,4)          | default 0                                |
| taxAmount      | decimal(18,4)          | default 0                                |
| totalAmount    | decimal(18,4)          |                                          |
| note           | varchar (nullable)     |                                          |

Relations:

- `ManyToOne` → `SupplierEntity`
- `ManyToOne` → `StoreEntity`
- `ManyToOne` → `UserEntity` (createdBy)
- `OneToMany` → `PurchaseOrderItemEntity` (cascade, eager)

---

### `PurchaseOrderItemEntity` → table `purchase_order_items`

| Column          | Type                      | Notes                                            |
| --------------- | ------------------------- | ------------------------------------------------ |
| id              | int PK                    |                                                  |
| purchaseOrderId | int FK                    |                                                  |
| variantId       | int FK → product_variants |                                                  |
| qtyOrdered      | decimal(12,4)             |                                                  |
| unitCost        | decimal(18,4)             |                                                  |
| discountAmount  | decimal(18,4)             | default 0                                        |
| taxAmount       | decimal(18,4)             | default 0                                        |
| lineTotal       | decimal(18,4)             | computed: qtyOrdered × unitCost − discount + tax |
| note            | varchar (nullable)        |                                                  |

Relations:

- `ManyToOne` → `PurchaseOrderEntity`
- `ManyToOne` → `ProductVariantEntity`

---

### `GoodsReceiptEntity` → table `goods_receipts`

| Column          | Type                   | Notes                                    |
| --------------- | ---------------------- | ---------------------------------------- |
| id              | int PK                 |                                          |
| code            | varchar UK             | auto-generated e.g. `GR-20260421-123456` |
| purchaseOrderId | int FK                 |                                          |
| storeId         | int FK → stores        | receiving store                          |
| receivedById    | int FK → users         |                                          |
| receiptStatus   | enum ReceiptStatus     | default `DRAFT`                          |
| receivedAt      | timestamptz (nullable) | set when completed                       |
| note            | varchar (nullable)     |                                          |

Relations:

- `ManyToOne` → `PurchaseOrderEntity`
- `ManyToOne` → `StoreEntity`
- `ManyToOne` → `UserEntity` (receivedBy)
- `OneToMany` → `GoodsReceiptItemEntity` (cascade, eager)

---

### `GoodsReceiptItemEntity` → table `goods_receipt_items`

| Column              | Type                      | Notes                        |
| ------------------- | ------------------------- | ---------------------------- |
| id                  | int PK                    |                              |
| goodsReceiptId      | int FK                    |                              |
| purchaseOrderItemId | int FK                    |                              |
| variantId           | int FK → product_variants | denormalized for convenience |
| qtyReceived         | decimal(12,4)             |                              |
| unitCost            | decimal(18,4)             | snapshot at time of receipt  |
| note                | varchar (nullable)        |                              |

Relations:

- `ManyToOne` → `GoodsReceiptEntity`
- `ManyToOne` → `PurchaseOrderItemEntity`
- `ManyToOne` → `ProductVariantEntity`

---

## API Endpoints

### Suppliers — `src/api/suppliers/`

| Method | Path             | operationId       | Description    |
| ------ | ---------------- | ----------------- | -------------- |
| GET    | `/suppliers`     | `listSuppliers`   | Paginated list |
| GET    | `/suppliers/:id` | `getSupplierById` | Get one        |
| POST   | `/suppliers`     | `createSupplier`  | Create         |
| PATCH  | `/suppliers/:id` | `updateSupplier`  | Update         |
| DELETE | `/suppliers/:id` | `deleteSupplier`  | Soft delete    |

---

### Purchase Orders — `src/api/purchase-orders/`

| Method | Path                           | operationId            | Description                           |
| ------ | ------------------------------ | ---------------------- | ------------------------------------- |
| GET    | `/purchase-orders`             | `listPurchaseOrders`   | List (optional `?storeId=`)           |
| GET    | `/purchase-orders/:id`         | `getPurchaseOrderById` | Get one with items                    |
| POST   | `/purchase-orders`             | `createPurchaseOrder`  | Create PO with items in one payload   |
| PATCH  | `/purchase-orders/:id`         | `updatePurchaseOrder`  | Update PO (only allowed when `DRAFT`) |
| PATCH  | `/purchase-orders/:id/confirm` | `confirmPurchaseOrder` | Transition `DRAFT → CONFIRMED`        |
| PATCH  | `/purchase-orders/:id/cancel`  | `cancelPurchaseOrder`  | Cancel if `DRAFT` or `CONFIRMED`      |

> PO is **locked after confirmation**. The update endpoint rejects requests when `purchaseStatus ≠ DRAFT`.

---

### Goods Receipts — `src/api/goods-receipts/`

| Method | Path                           | operationId            | Description                                  |
| ------ | ------------------------------ | ---------------------- | -------------------------------------------- |
| GET    | `/goods-receipts`              | `listGoodsReceipts`    | List (optional `?purchaseOrderId=`)          |
| GET    | `/goods-receipts/:id`          | `getGoodsReceiptById`  | Get one with items                           |
| POST   | `/goods-receipts`              | `createGoodsReceipt`   | Create GR with received items in one payload |
| PATCH  | `/goods-receipts/:id/complete` | `completeGoodsReceipt` | Complete + trigger inventory update          |
| PATCH  | `/goods-receipts/:id/cancel`   | `cancelGoodsReceipt`   | Cancel if still `DRAFT`                      |

---

## Key Business Rules

1. `purchase_orders.code` and `goods_receipts.code` are unique and auto-generated.
2. A PO can have **multiple goods receipts** over time (partial deliveries).
3. Total `qtyReceived` across all completed receipts for a PO item **must not exceed** `qtyOrdered`.
4. Inventory increases **only when** a goods receipt is **completed** (not on creation).
5. `completeGoodsReceipt` runs in a **single DB transaction**:
   - Validate qty limits per PO item
   - Save receipt + items
   - Upsert `inventories` (add `qtyReceived`)
   - Insert `stock_movements` with type `PURCHASE_IN`
   - Update `product_variants.costPrice` to the `unitCost` from each receipt item
   - Recompute PO status → `PARTIALLY_RECEIVED` or `RECEIVED`
6. PO status transitions: `DRAFT → CONFIRMED → PARTIALLY_RECEIVED → RECEIVED`
7. Cancellation allowed only on `DRAFT` or `CONFIRMED` POs and `DRAFT` receipts.
8. **GR creation** is allowed only when PO status is `CONFIRMED` or `PARTIALLY_RECEIVED`. Creating a GR against a `DRAFT` PO is blocked.
9. **PO update** (`PATCH /purchase-orders/:id`) is allowed only when PO status is `DRAFT`. Runs in a single DB transaction: deletes all existing `purchase_order_items` for the PO, then inserts the new items from the request payload. Totals are recalculated on every update.

---

## Translation Keys to Add

```json
// assets/locales/en/translation.json
{
  "SupplierNotFound": "Supplier not found",
  "SupplierCodeAlreadyExists": "Supplier code already exists",
  "PurchaseOrderNotFound": "Purchase order not found",
  "PurchaseOrderCannotCancel": "Purchase order cannot be cancelled at its current status",
  "PurchaseOrderNotConfirmed": "Purchase order must be confirmed before receiving goods",
  "GoodsReceiptNotFound": "Goods receipt not found",
  "GoodsReceiptCannotCancel": "Goods receipt cannot be cancelled at its current status",
  "GoodsReceiptQtyExceeded": "Received quantity exceeds the remaining ordered quantity",
  "GoodsReceiptNotDraft": "Goods receipt is not in draft status",
  "PurchaseOrderNotDraft": "Purchase order can only be edited in draft status",
  "PurchaseOrderCannotReceive": "Purchase order must be confirmed or partially received before creating a goods receipt"
}
```

---

## Decisions Locked

| #   | Question                             | Decision                                                                                                   |
| --- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| 1   | Multiple GR on partially-received PO | ✅ Allowed when PO is `CONFIRMED` or `PARTIALLY_RECEIVED`                                                  |
| 2   | PO mutability                        | ✅ `PATCH /purchase-orders/:id` added; full item replacement in one transaction; locked after confirmation |
| 3   | GR against non-confirmed PO          | ✅ Blocked for `DRAFT`; only allowed for `CONFIRMED` and `PARTIALLY_RECEIVED`                              |
| 4   | Cost price update on variant         | ✅ `product_variants.costPrice` updated to `unitCost` inside the `completeGoodsReceipt` transaction        |
| 5   | Supplier code                        | ✅ Manually entered by staff; unique constraint retained; allows matching external systems                 |
