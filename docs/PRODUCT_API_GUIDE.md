# Product API — Frontend Integration Guide

## Table of Contents

1. [Overview](#overview)
2. [Data Model](#data-model)
3. [Attribute Scope Rules](#attribute-scope-rules)
4. [Product Type Rules](#product-type-rules)
5. [API Reference](#api-reference)
6. [Integration Flows](#integration-flows)

---

## Overview

All endpoints require `Authorization: Bearer <token>` header.

**Success response envelope:**

```json
{ "data": ..., "success": true }
```

**Paginated response:**

```json
{ "data": [...], "total": 100, "page": 1, "limit": 20, "totalPages": 5 }
```

---

## Data Model

### Product

```ts
{
  id: number
  code: string                    // unique, e.g. "PRD-0001"
  productType: "SIMPLE" | "VARIABLE"
  hasVariants: boolean            // true if VARIABLE
  trackInventory: boolean
  allowBackOrder: boolean
  thumbnail: string | null
  brandId: number | null
  primaryCategoryId: number | null
  taxId: number | null
  businessTypeId: number | null   // business classification (Custom Tailor, Retail, etc.)
  translations: ProductTranslation[]
  attributeValues: ProductAttributeValue[]  // PRODUCT-scoped attributes only
  status: "ACTIVE" | "INACTIVE"
  createdAt: string
  updatedAt: string
}
```

### ProductTranslation

```ts
{
  id: number;
  language: 'en' | 'kh';
  name: string;
  shortName: string | null;
  description: string | null;
}
```

### ProductAttributeValue _(PRODUCT-scoped, on the product itself)_

```ts
{
  id: number;
  attributeId: number;
  attributeValueId: number;
  attribute: AttributeEntity; // eager-loaded (includes translations, code, scope)
  attributeValue: AttributeValueEntity; // eager-loaded (includes translations, code)
}
```

### ProductVariant

```ts
{
  id: number
  productId: number
  sku: string                     // unique across all products
  barcode: string | null
  sellingPrice: number
  costPrice: number | null
  compareAtPrice: number | null   // original price for showing discounts
  weight: number | null           // in kg
  image: string | null
  attributeValues: VariantAttributeValue[]  // VARIANT-scoped axis attributes only
  status: "ACTIVE" | "INACTIVE"
  createdAt: string
  updatedAt: string
}
```

### VariantAttributeValue _(VARIANT-scoped, on each variant)_

```ts
{
  id: number;
  attributeId: number;
  attributeValueId: number;
  attribute: AttributeEntity; // eager-loaded
  attributeValue: AttributeValueEntity; // eager-loaded
}
```

---

## Attribute Scope Rules

Attributes have a `scope` field that determines where they can be assigned:

| `scope`   | Assigned to        | Purpose                                            | Example                         |
| --------- | ------------------ | -------------------------------------------------- | ------------------------------- |
| `PRODUCT` | The product itself | Shared across all variants — describes the product | Fabric, Sleeve Type, Care Label |
| `VARIANT` | Each variant SKU   | Differentiates variants from each other            | Color, Size, Shoe Size          |

> Additionally, `VARIANT`-scoped attributes must have `isVariantAxis: true` to be used in variant combinations.

**UI guidance:**

- In the **product form** → show only attributes where `scope = PRODUCT`
- In the **variant setup** → show only attributes where `scope = VARIANT` AND `isVariantAxis = true`

---

## Product Type Rules

| Rule                        | `SIMPLE`       | `VARIABLE`  |
| --------------------------- | -------------- | ----------- |
| Max variants                | **1**          | Unlimited   |
| Variant `attributeValues`   | ❌ Not allowed | ✅ Required |
| `PRODUCT`-scoped attributes | ✅ Allowed     | ✅ Allowed  |

**Errors thrown on violation:**

| Error                                         | Trigger                                                |
| --------------------------------------------- | ------------------------------------------------------ |
| `400 SimpleProductCannotHaveMultipleVariants` | Adding a second variant to a SIMPLE product            |
| `400 SimpleProductCannotHaveAttributeValues`  | Adding `attributeValues` to a SIMPLE product's variant |

---

## API Reference

### Products

#### `GET /products`

List products (paginated).

| Query Param         | Type                   | Description                  |
| ------------------- | ---------------------- | ---------------------------- |
| `page`              | `number`               | Page number (default: 1)     |
| `limit`             | `number`               | Items per page (default: 20) |
| `search`            | `string`               | Search by code or name       |
| `status`            | `ACTIVE` \| `INACTIVE` | Filter by status             |
| `brandId`           | `number`               | Filter by brand              |
| `primaryCategoryId` | `number`               | Filter by category           |
| `productType`       | `SIMPLE` \| `VARIABLE` | Filter by type               |

---

#### `GET /products/:id`

Get a product by ID. Includes `translations` and `attributeValues` (PRODUCT-scoped).
Does **not** include variants — fetch variants separately via `GET /products/:id/variants`.

---

#### `POST /products`

Create a product.

```json
{
  "code": "SHIRT-WHITE",
  "productType": "SIMPLE",
  "businessTypeId": 1,
  "brandId": 2,
  "primaryCategoryId": 3,
  "taxId": 1,
  "thumbnail": "https://cdn.example.com/shirt.jpg",
  "trackInventory": true,
  "allowBackOrder": false,
  "translations": [
    { "language": "en", "name": "White Shirt", "shortName": "W.Shirt", "description": "Classic white shirt." },
    { "language": "kh", "name": "អាវស" }
  ]
}
```

| Field               | Required | Description                      |
| ------------------- | -------- | -------------------------------- |
| `code`              | ✅       | Unique product code              |
| `translations`      | ✅       | At least one translation         |
| `productType`       | ❌       | `SIMPLE` (default) or `VARIABLE` |
| `businessTypeId`    | ❌       | Business classification ID       |
| `brandId`           | ❌       | Brand ID                         |
| `primaryCategoryId` | ❌       | Category ID                      |
| `taxId`             | ❌       | Tax ID                           |
| `thumbnail`         | ❌       | Image URL                        |
| `trackInventory`    | ❌       | Default: `true`                  |
| `allowBackOrder`    | ❌       | Default: `false`                 |

---

#### `PATCH /products/:id`

Partial update. All fields optional. `translations` array is **merged by language** — only send languages you want to update.

---

#### `DELETE /products/:id`

Soft delete. Returns `{ "data": null, "success": true }`.

---

### Product Variants

Base path: `/products/:productId/variants`

#### `GET /products/:productId/variants`

List all variants of a product.

---

#### `GET /products/:productId/variants/check-sku?sku=XXX`

Check if a SKU is available before creating.

```json
{ "data": { "available": true } }
```

---

#### `POST /products/:productId/variants`

Create a variant.

**For SIMPLE product** — no `attributeValues`:

```json
{
  "sku": "SHIRT-WHITE-001",
  "sellingPrice": 25.0,
  "costPrice": 12.0,
  "barcode": "1234567890123"
}
```

**For VARIABLE product** — must include `attributeValues`:

```json
{
  "sku": "DRESS-FLORAL-RED-S",
  "sellingPrice": 49.99,
  "costPrice": 22.0,
  "attributeValues": [
    { "attributeId": 1, "attributeValueId": 3 },
    { "attributeId": 2, "attributeValueId": 7 }
  ]
}
```

| Field             | Required                   | Description                                  |
| ----------------- | -------------------------- | -------------------------------------------- |
| `sku`             | ✅                         | Unique SKU                                   |
| `sellingPrice`    | ✅                         | Selling price                                |
| `barcode`         | ❌                         | EAN / UPC barcode                            |
| `costPrice`       | ❌                         | Purchase / cost price                        |
| `compareAtPrice`  | ❌                         | Original price (for showing discounts)       |
| `weight`          | ❌                         | Weight in kg                                 |
| `image`           | ❌                         | Variant image URL                            |
| `attributeValues` | ❌ (required for VARIABLE) | Array of `{ attributeId, attributeValueId }` |

**Errors:**

| Error                                         | Meaning                                                      |
| --------------------------------------------- | ------------------------------------------------------------ |
| `400 SimpleProductCannotHaveMultipleVariants` | SIMPLE product already has a variant                         |
| `400 SimpleProductCannotHaveAttributeValues`  | SIMPLE product variant cannot have attribute values          |
| `400 AttributeNotVariantAxis`                 | Attribute is not `scope=VARIANT` or `isVariantAxis=true`     |
| `400 VariantAttributeValueMismatch`           | `attributeValueId` doesn't belong to the given `attributeId` |
| `409 VariantAttributeDuplicateAttribute`      | Same attribute listed twice in the same variant              |
| `409 ProductVariantSkuAlreadyExists`          | SKU already in use                                           |

---

#### `PATCH /products/:productId/variants/:id`

Partial update. If `attributeValues` is provided, it **replaces all** existing values for that variant.

---

#### `DELETE /products/:productId/variants/:id`

Soft delete a variant.

---

### Product Attributes _(PRODUCT-scoped)_

Base path: `/products/:productId/attributes`

These store attribute values that apply to the **whole product** (e.g. Fabric = Cotton, Sleeve = Short Sleeve).
Only attributes with `scope = PRODUCT` are accepted here.

#### `GET /products/:productId/attributes`

List current PRODUCT-scoped attribute values of a product.

---

#### `PUT /products/:productId/attributes`

**Replace all** product attribute values. Send the complete desired set — this operation is idempotent.

```json
{
  "items": [
    { "attributeId": 5, "attributeValueId": 12 },
    { "attributeId": 6, "attributeValueId": 18 }
  ]
}
```

> To **clear all** attributes: `PUT` with `{ "items": [] }`

**Errors:**

| Error                                    | Meaning                               |
| ---------------------------------------- | ------------------------------------- |
| `400 ProductAttributeNotProductScope`    | Attribute is not `scope=PRODUCT`      |
| `400 VariantAttributeValueMismatch`      | Value doesn't belong to the attribute |
| `409 ProductAttributeDuplicateAttribute` | Same attribute listed twice           |

---

#### `DELETE /products/:productId/attributes/:attributeId`

Remove a single attribute assignment from the product.

---

## Integration Flows

---

### Flow 1 — Create a SIMPLE Product (e.g. White T-Shirt)

A SIMPLE product has exactly **one variant (SKU)**. It cannot have variant-axis attribute values on its variant, and you cannot add a second variant.

**Step 1 — Create the product shell**

Call `POST /products` with `productType: "SIMPLE"`. This creates the product record without any pricing or stock. Save the returned `id` (e.g. `10`).

```json
POST /products
{
  "productType": "SIMPLE",
  "code": "TSHIRT-WHITE",
  "businessTypeId": 1,
  "trackInventory": true,
  "translations": [
    { "language": "en", "name": "White T-Shirt" },
    { "language": "kh", "name": "អាវទីសពណ៌ស" }
  ]
}
```

**Step 2 — Assign product-level attributes (optional)**

Use `PUT /products/10/attributes` to attach attributes that describe the product as a whole (e.g. Fabric, Material). These must have `scope = "PRODUCT"`. You can skip this step if the product has no shared descriptive attributes.

```json
PUT /products/10/attributes
{
  "items": [
    { "attributeId": 5, "attributeValueId": 12 }
  ]
}
```

> If you submit an attribute with `scope = "VARIANT"`, the API returns `400 ProductAttributeNotProductScope`.

**Step 3 — Create the single SKU**

Call `POST /products/10/variants`. Do **not** include `attributeValues` — a SIMPLE product's variant carries no variant-axis combinations.

```json
POST /products/10/variants
{
  "sku": "TSHIRT-WHITE-001",
  "sellingPrice": 15.00,
  "costPrice": 7.00,
  "stock": 100
}
```

> - If you try to add a second variant, the API returns `400 SimpleProductCannotHaveMultipleVariants`.
> - If you include `attributeValues` in the body, the API returns `400 SimpleProductCannotHaveAttributeValues`.

**Result:** product has `productType = "SIMPLE"`, one variant, no variant attribute combinations.

---

### Flow 2 — Create a VARIABLE Product (e.g. Floral Dress)

A VARIABLE product has **multiple variants**, each identified by a unique combination of variant-axis attribute values (e.g. Color + Size). The product also carries shared PRODUCT-scoped attributes (e.g. Fabric).

**Step 1 — Load available attributes**

Before building the form, fetch attributes to know what options exist:

```
GET /attributes
```

Split the result into two groups client-side:

| Group              | Filter                                       | UI purpose                             |
| ------------------ | -------------------------------------------- | -------------------------------------- |
| Product attributes | `scope = "PRODUCT"`                          | Shared descriptors (Fabric, Material…) |
| Variant axes       | `scope = "VARIANT" AND isVariantAxis = true` | Combination dimensions (Color, Size…)  |

**Step 2 — Create the product shell**

```json
POST /products
{
  "productType": "VARIABLE",
  "code": "DRESS-FLORAL",
  "businessTypeId": 1,
  "trackInventory": true,
  "translations": [
    { "language": "en", "name": "Floral Dress" },
    { "language": "kh", "name": "រ៉ូបផ្កា" }
  ]
}
```

Save the returned `id` (e.g. `11`).

**Step 3 — Assign product-level attributes**

Assign attributes that apply to all variants of this product (e.g. Fabric = Chiffon, Sleeve = Long Sleeve). These must be `scope = "PRODUCT"` attributes.

```json
PUT /products/11/attributes
{
  "items": [
    { "attributeId": 5, "attributeValueId": 14 },
    { "attributeId": 6, "attributeValueId": 20 }
  ]
}
```

> Sending the same `attributeId` twice returns `409 ProductAttributeDuplicateAttribute`.

**Step 4 — Create variants (one per combination)**

Each variant must include `attributeValues` that reference **variant-axis** attributes only (`scope = "VARIANT" AND isVariantAxis = true`). Create one variant per unique combination.

```json
POST /products/11/variants
{
  "sku": "DRESS-FLORAL-RED-S",
  "sellingPrice": 49.99,
  "costPrice": 22.00,
  "stock": 30,
  "attributeValues": [
    { "attributeId": 1, "attributeValueId": 3 },
    { "attributeId": 2, "attributeValueId": 7 }
  ]
}
```

Repeat for every combination (Red/M, Black/S, Black/M, etc.).

> - If `attributeId` references an attribute that is not a variant axis, the API returns `400 AttributeNotVariantAxis`.
> - If `attributeValueId` does not belong to the given `attributeId`, the API returns `400 VariantAttributeValueMismatch`.

**Step 5 — Verify**

Call `GET /products/11` and confirm:

- `attributeValues` array contains the product-level attributes (Fabric, Sleeve).
- `variants` array contains one entry per combination, each with its own `attributeValues`.

**Result:** product has `productType = "VARIABLE"`, N variants each with distinct attribute combinations, plus shared product-level attributes.

---

### Flow 3 — Update or Replace Product Attributes

To change which PRODUCT-scoped attributes are set on a product, call `PUT /products/:productId/attributes` again with the **full desired list**. The API replaces all existing entries — it is not a partial merge.

```json
PUT /products/10/attributes
{
  "items": [
    { "attributeId": 5, "attributeValueId": 13 }
  ]
}
```

To remove a single attribute without affecting the others:

```
DELETE /products/10/attributes/5
```

---

### Flow 4 — Load attributes for the product form UI

```
GET /attributes
```

Filter client-side:

- `scope = "PRODUCT"` → show in the **product attribute section** (applies to the whole product)
- `scope = "VARIANT" AND isVariantAxis = true` → show in the **variant combination builder** (each selected axis becomes a dimension)
