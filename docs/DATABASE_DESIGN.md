# Database Design

> PostgreSQL · TypeORM · Soft-delete via `deletedAt`

---

## Base Entity (abstract)

All tables inherit these columns.

| Column      | Type          | Constraints              | Notes                     |
| ----------- | ------------- | ------------------------ | ------------------------- |
| `id`        | `integer`     | PK, auto-increment       |                           |
| `status`    | `enum`        | NOT NULL, default ACTIVE | `ACTIVE` \| `INACTIVE`    |
| `createdAt` | `timestamptz` | NOT NULL                 | Auto-set on insert        |
| `updatedAt` | `timestamptz` | NOT NULL                 | Auto-set on update        |
| `deletedAt` | `timestamptz` | NULLABLE                 | Soft-delete; NULL = alive |

---

## Tables

### `users`

Stores staff accounts and super-admin credentials.

| Column              | Type          | Constraints             | Notes                                                           |
| ------------------- | ------------- | ----------------------- | --------------------------------------------------------------- |
| _(BaseEntity)_      |               |                         |                                                                 |
| `username`          | `varchar`     | NOT NULL, UNIQUE        |                                                                 |
| `password`          | `varchar`     | NOT NULL, hidden        | Bcrypt hash                                                     |
| `pin`               | `varchar`     | NULLABLE, hidden        | Hashed 4–6 digit POS terminal PIN                               |
| `refreshToken`      | `varchar`     | NULLABLE, hidden        | Hashed; rotated on every refresh                                |
| `firstName`         | `varchar`     | NOT NULL                |                                                                 |
| `lastName`          | `varchar`     | NOT NULL                |                                                                 |
| `email`             | `varchar`     | NULLABLE, UNIQUE        |                                                                 |
| `phone`             | `varchar`     | NULLABLE, UNIQUE        |                                                                 |
| `avatar`            | `varchar`     | NULLABLE                | URL / path                                                      |
| `gender`            | `enum`        | NULLABLE                | `MALE` \| `FEMALE` \| `OTHER` \| `PREFER_NOT_TO_SAY`            |
| `userStatus`        | `enum`        | NOT NULL                | `ACTIVE` \| `INACTIVE` \| `SUSPENDED` \| `PENDING_VERIFICATION` |
| `isSuperAdmin`      | `boolean`     | NOT NULL, default false |                                                                 |
| `storeId`           | `integer`     | NULLABLE, FK → `stores` | SET NULL on store delete                                        |
| `myId`              | `varchar`     | NOT NULL, UNIQUE        | Format: `STAF-0001`                                             |
| `emailVerifiedAt`   | `timestamptz` | NULLABLE                |                                                                 |
| `lastLoginAt`       | `timestamptz` | NULLABLE                |                                                                 |
| `lastLoginIp`       | `varchar`     | NULLABLE                |                                                                 |
| `passwordChangedAt` | `timestamptz` | NULLABLE                |                                                                 |

**Relations**

- `storeId` → `stores.id` (ManyToOne, SET NULL)

---

### `stores`

Physical or virtual POS store locations.

| Column              | Type             | Constraints                 | Notes                              |
| ------------------- | ---------------- | --------------------------- | ---------------------------------- |
| _(BaseEntity)_      |                  |                             |                                    |
| `code`              | `varchar`        | NOT NULL, UNIQUE            | e.g. `BR-001`, printed on receipts |
| `phone`             | `varchar`        | NULLABLE                    |                                    |
| `email`             | `varchar`        | NULLABLE                    |                                    |
| `address`           | `varchar`        | NULLABLE                    |                                    |
| `city`              | `varchar`        | NULLABLE                    |                                    |
| `postalCode`        | `varchar`        | NULLABLE                    |                                    |
| `country`           | `varchar`        | NULLABLE                    |                                    |
| `latitude`          | `decimal(10, 7)` | NULLABLE                    |                                    |
| `longitude`         | `decimal(10, 7)` | NULLABLE                    |                                    |
| `taxId`             | `varchar`        | NULLABLE                    | Business tax registration number   |
| `defaultCurrencyId` | `integer`        | NULLABLE, FK → `currencies` | Store's default currency           |
| `defaultTaxId`      | `integer`        | NULLABLE, FK → `taxes`      | Store's default tax rule           |
| `timezone`          | `varchar`        | NULLABLE                    | e.g. `Asia/Phnom_Penh`             |

**Relations**

- `defaultCurrencyId` → `currencies.id` (ManyToOne, nullable)
- `defaultTaxId` → `taxes.id` (ManyToOne, nullable)
- `store_translations` (OneToMany, cascade + eager)
- `store_payment_methods` (OneToMany)
- `users` — staff assigned to this store (OneToMany)

---

### `store_translations`

Localised names for each store, one row per language.

| Column         | Type      | Constraints             | Notes          |
| -------------- | --------- | ----------------------- | -------------- |
| _(BaseEntity)_ |           |                         |                |
| `name`         | `varchar` | NOT NULL                | Localised name |
| `language`     | `enum`    | NOT NULL                | `en` \| `kh`   |
| `storeId`      | `integer` | NOT NULL, FK → `stores` | CASCADE delete |

**Relations**

- `storeId` → `stores.id` (ManyToOne, CASCADE)

---

### `store_payment_methods`

Maps which payment methods are enabled for each store.

| Column            | Type      | Constraints                      | Notes          |
| ----------------- | --------- | -------------------------------- | -------------- |
| _(BaseEntity)_    |           |                                  |                |
| `storeId`         | `integer` | NOT NULL, FK → `stores`          | CASCADE delete |
| `paymentMethodId` | `integer` | NOT NULL, FK → `payment_methods` | CASCADE delete |

**Unique constraint:** `(storeId, paymentMethodId)`

**Relations**

- `storeId` → `stores.id` (ManyToOne, CASCADE)
- `paymentMethodId` → `payment_methods.id` (ManyToOne, CASCADE, eager)

---

### `currencies`

Supported currencies with exchange rates relative to a single base currency.

| Column         | Type             | Constraints             | Notes                          |
| -------------- | ---------------- | ----------------------- | ------------------------------ |
| _(BaseEntity)_ |                  |                         |                                |
| `code`         | `varchar(3)`     | NOT NULL, UNIQUE        | ISO 4217, e.g. `USD`, `KHR`    |
| `name`         | `varchar`        | NOT NULL                | e.g. `US Dollar`               |
| `symbol`       | `varchar(10)`    | NOT NULL                | e.g. `$`, `៛`                  |
| `rateToBase`   | `decimal(18, 6)` | NOT NULL                | Exchange rate to base currency |
| `isBase`       | `boolean`        | NOT NULL, default false | Only one row should be `true`  |

---

### `taxes`

Global master tax rules applied to stores and (future) products.

| Column         | Type            | Constraints             | Notes                              |
| -------------- | --------------- | ----------------------- | ---------------------------------- |
| _(BaseEntity)_ |                 |                         |                                    |
| `code`         | `varchar`       | NOT NULL, UNIQUE        | e.g. `VAT_10`, `GST`               |
| `rate`         | `decimal(8, 4)` | NOT NULL                | Tax rate value (e.g. `10` for 10%) |
| `type`         | `enum`          | NOT NULL                | `PERCENTAGE` \| `FIXED`            |
| `isDefault`    | `boolean`       | NOT NULL, default false | Only one row should be `true`      |
| `description`  | `varchar`       | NULLABLE                |                                    |

**Relations**

- `tax_translations` (OneToMany, cascade + eager)

---

### `tax_translations`

Localised names for each tax rule, one row per language.

| Column         | Type      | Constraints            | Notes          |
| -------------- | --------- | ---------------------- | -------------- |
| _(BaseEntity)_ |           |                        |                |
| `name`         | `varchar` | NOT NULL               | Localised name |
| `language`     | `enum`    | NOT NULL               | `en` \| `kh`   |
| `taxId`        | `integer` | NOT NULL, FK → `taxes` | CASCADE delete |

**Relations**

- `taxId` → `taxes.id` (ManyToOne, CASCADE)

---

### `payment_methods`

Global master list of available payment methods (e.g. cash, card, QR).

| Column         | Type          | Constraints      | Notes                      |
| -------------- | ------------- | ---------------- | -------------------------- |
| _(BaseEntity)_ |               |                  |                            |
| `code`         | `varchar(50)` | NOT NULL, UNIQUE | e.g. `CASH`, `CREDIT_CARD` |
| `icon`         | `varchar`     | NULLABLE         | Icon URL / key             |

**Relations**

- `payment_method_translations` (OneToMany, cascade + eager)

---

### `payment_method_translations`

Localised names for each payment method, one row per language.

| Column            | Type      | Constraints                      | Notes          |
| ----------------- | --------- | -------------------------------- | -------------- |
| _(BaseEntity)_    |           |                                  |                |
| `name`            | `varchar` | NOT NULL                         | Localised name |
| `language`        | `enum`    | NOT NULL                         | `en` \| `kh`   |
| `paymentMethodId` | `integer` | NOT NULL, FK → `payment_methods` | CASCADE delete |

**Relations**

- `paymentMethodId` → `payment_methods.id` (ManyToOne, CASCADE)

---

### `brands`

Product brand master data.

| Column         | Type      | Constraints      | Notes                  |
| -------------- | --------- | ---------------- | ---------------------- |
| _(BaseEntity)_ |           |                  |                        |
| `code`         | `varchar` | NOT NULL, UNIQUE | e.g. `NIKE`, `SAMSUNG` |
| `logo`         | `varchar` | NULLABLE         | Logo URL / path        |

**Relations**

- `brand_translations` (OneToMany, cascade + eager)

---

### `brand_translations`

Localised names and descriptions for each brand, one row per language.

| Column         | Type      | Constraints             | Notes                 |
| -------------- | --------- | ----------------------- | --------------------- |
| _(BaseEntity)_ |           |                         |                       |
| `language`     | `enum`    | NOT NULL                | `en` \| `kh`          |
| `name`         | `varchar` | NOT NULL                | Localised name        |
| `description`  | `varchar` | NULLABLE                | Localised description |
| `brandId`      | `integer` | NOT NULL, FK → `brands` | CASCADE delete        |

**Relations**

- `brandId` → `brands.id` (ManyToOne, CASCADE)

---

### `categories`

Hierarchical product / service category tree (self-referential).

| Column         | Type      | Constraints                 | Notes                                 |
| -------------- | --------- | --------------------------- | ------------------------------------- |
| _(BaseEntity)_ |           |                             |                                       |
| `code`         | `varchar` | NOT NULL, UNIQUE            | Short code, e.g. `FOOD`, `BEVERAGE`   |
| `parentId`     | `integer` | NULLABLE, FK → `categories` | NULL = root node; SET NULL on delete  |
| `level`        | `integer` | NOT NULL, default 0         | Depth in tree; 0 = root               |
| `sortOrder`    | `integer` | NOT NULL, default 0         | Display ordering within siblings      |
| `isLeaf`       | `boolean` | NOT NULL, default false     | `true` = no children (can hold items) |
| `image`        | `varchar` | NULLABLE                    | URL / path to category image          |

**Relations**

- `parent` → `categories.id` (ManyToOne self-ref, SET NULL on delete)
- `children` (OneToMany self-ref)
- `category_translations` (OneToMany, cascade + eager)

---

### `category_translations`

Localised names and descriptions for each category, one row per language.

| Column         | Type      | Constraints                 | Notes                 |
| -------------- | --------- | --------------------------- | --------------------- |
| _(BaseEntity)_ |           |                             |                       |
| `language`     | `enum`    | NOT NULL                    | `en` \| `kh`          |
| `name`         | `varchar` | NOT NULL                    | Localised name        |
| `description`  | `varchar` | NULLABLE                    | Localised description |
| `categoryId`   | `integer` | NOT NULL, FK → `categories` | CASCADE delete        |

**Relations**

- `categoryId` → `categories.id` (ManyToOne, CASCADE)

---

### `products`

Product catalog master data.

| Column              | Type      | Constraints                 | Notes                                      |
| ------------------- | --------- | --------------------------- | ------------------------------------------ |
| _(BaseEntity)_      |           |                             |                                            |
| `code`              | `varchar` | NOT NULL, UNIQUE            | e.g. `PRD-0001`                            |
| `brandId`           | `integer` | NULLABLE, FK → `brands`     | SET NULL on brand delete                   |
| `primaryCategoryId` | `integer` | NULLABLE, FK → `categories` | SET NULL on category delete                |
| `taxId`             | `integer` | NULLABLE, FK → `taxes`      | SET NULL on tax delete                     |
| `thumbnail`         | `varchar` | NULLABLE                    | URL / path to primary product image        |
| `productType`       | `enum`    | NOT NULL, default SIMPLE    | `SIMPLE` \| `VARIABLE`                     |
| `hasVariants`       | `boolean` | NOT NULL, default false     | `true` = product has multiple SKU variants |
| `trackInventory`    | `boolean` | NOT NULL, default true      | Enable stock level tracking                |
| `allowBackOrder`    | `boolean` | NOT NULL, default false     | Allow orders when out of stock             |

**Relations**

- `brandId` → `brands.id` (ManyToOne, nullable, SET NULL)
- `primaryCategoryId` → `categories.id` (ManyToOne, nullable, SET NULL)
- `taxId` → `taxes.id` (ManyToOne, nullable, SET NULL)
- `product_translations` (OneToMany, cascade + eager)
- `product_variants` (OneToMany, cascade)

---

### `product_translations`

Localised names and descriptions for each product, one row per language.

| Column         | Type      | Constraints               | Notes                 |
| -------------- | --------- | ------------------------- | --------------------- |
| _(BaseEntity)_ |           |                           |                       |
| `language`     | `enum`    | NOT NULL                  | `en` \| `kh`          |
| `name`         | `varchar` | NOT NULL                  | Localised name        |
| `shortName`    | `varchar` | NULLABLE                  | Short display name    |
| `description`  | `text`    | NULLABLE                  | Localised description |
| `productId`    | `integer` | NOT NULL, FK → `products` | CASCADE delete        |

**Relations**

- `productId` → `products.id` (ManyToOne, CASCADE)

---

### `product_variants`

SKU-level variants for a product (size, colour, etc.).

| Column           | Type             | Constraints               | Notes                                    |
| ---------------- | ---------------- | ------------------------- | ---------------------------------------- |
| _(BaseEntity)_   |                  |                           |                                          |
| `productId`      | `integer`        | NOT NULL, FK → `products` | CASCADE delete                           |
| `sku`            | `varchar`        | NOT NULL, UNIQUE          | Stock keeping unit identifier            |
| `barcode`        | `varchar`        | NULLABLE, UNIQUE          | EAN / UPC barcode                        |
| `costPrice`      | `decimal(18, 4)` | NULLABLE                  | Purchase / cost price                    |
| `sellingPrice`   | `decimal(18, 4)` | NOT NULL                  | Retail selling price                     |
| `compareAtPrice` | `decimal(18, 4)` | NULLABLE                  | Original price for strikethrough display |
| `weight`         | `decimal(10, 3)` | NULLABLE                  | Weight in kg                             |

**Relations**

- `productId` → `products.id` (ManyToOne, CASCADE)

---

### `attributes`

Product attribute definitions (e.g. Color, Size, Material).

| Column          | Type      | Constraints             | Notes                                                                   |
| --------------- | --------- | ----------------------- | ----------------------------------------------------------------------- |
| _(BaseEntity)_  |           |                         |                                                                         |
| `code`          | `varchar` | NOT NULL, UNIQUE        | e.g. `COLOR`, `SIZE`                                                    |
| `inputType`     | `enum`    | NOT NULL                | `TEXT` \| `SELECT` \| `MULTISELECT` \| `COLOR` \| `BOOLEAN` \| `NUMBER` |
| `scope`         | `enum`    | NOT NULL                | `PRODUCT` \| `VARIANT`                                                  |
| `isVariantAxis` | `boolean` | NOT NULL, default false | `true` = used to generate product variants                              |
| `sortOrder`     | `integer` | NOT NULL, default 0     | Display ordering                                                        |

**Relations**

- `attribute_translations` (OneToMany, cascade + eager)
- `attribute_values` (OneToMany, cascade)

---

### `attribute_translations`

Localised names for each attribute, one row per language.

| Column         | Type      | Constraints                 | Notes          |
| -------------- | --------- | --------------------------- | -------------- |
| _(BaseEntity)_ |           |                             |                |
| `language`     | `enum`    | NOT NULL                    | `en` \| `kh`   |
| `name`         | `varchar` | NOT NULL                    | Localised name |
| `attributeId`  | `integer` | NOT NULL, FK → `attributes` | CASCADE delete |

**Relations**

- `attributeId` → `attributes.id` (ManyToOne, CASCADE)

---

### `attribute_values`

Permitted values for an attribute (used for SELECT / MULTISELECT / COLOR types).

| Column         | Type      | Constraints                 | Notes                                 |
| -------------- | --------- | --------------------------- | ------------------------------------- |
| _(BaseEntity)_ |           |                             |                                       |
| `code`         | `varchar` | NOT NULL                    | e.g. `RED`, `XL`                      |
| `attributeId`  | `integer` | NOT NULL, FK → `attributes` | CASCADE delete                        |
| `valueKey`     | `varchar` | NULLABLE                    | Machine-readable key / slug           |
| `sortOrder`    | `integer` | NOT NULL, default 0         | Display ordering within the attribute |
| `colorHex`     | `varchar` | NULLABLE                    | Hex color code (COLOR type only)      |

**Unique constraint:** `(attributeId, code)`

**Relations**

- `attributeId` → `attributes.id` (ManyToOne, CASCADE)
- `attribute_value_translations` (OneToMany, cascade + eager)

---

### `attribute_value_translations`

Localised display labels for each attribute value, one row per language.

| Column             | Type      | Constraints                       | Notes           |
| ------------------ | --------- | --------------------------------- | --------------- |
| _(BaseEntity)_     |           |                                   |                 |
| `language`         | `enum`    | NOT NULL                          | `en` \| `kh`    |
| `value`            | `varchar` | NOT NULL                          | Localised label |
| `attributeValueId` | `integer` | NOT NULL, FK → `attribute_values` | CASCADE delete  |

**Relations**

- `attributeValueId` → `attribute_values.id` (ManyToOne, CASCADE)

---

## Entity Relationship Overview

```
stores ──────────────────────────────── store_translations
  │  (OneToMany, cascade+eager)              (ManyToOne)
  │
  ├── defaultCurrency → currencies (ManyToOne, nullable)
  │
  ├── defaultTax → taxes (ManyToOne, nullable)
  │
  ├── store_payment_methods ──────────── payment_methods
  │     (OneToMany)                           (ManyToOne, eager)
  │
  └── users (OneToMany — staff)
        (ManyToOne storeId → stores.id, SET NULL)

payment_methods ─────────────────────── payment_method_translations
  (OneToMany, cascade+eager)                 (ManyToOne)

taxes ───────────────────────────────── tax_translations
  (OneToMany, cascade+eager)                 (ManyToOne)

brands ──────────────────────────────── brand_translations
  (OneToMany, cascade+eager)                 (ManyToOne)

categories ──────────────────────────── category_translations
  │  (OneToMany, cascade+eager)              (ManyToOne)
  │
  └── categories (self-ref parent_of)
        (ManyToOne parentId → categories.id, SET NULL)

attributes ──────────────────────────── attribute_translations
  │  (OneToMany, cascade+eager)              (ManyToOne)
  │
  └── attribute_values ───────────────── attribute_value_translations
        (OneToMany, cascade)                 (OneToMany, cascade+eager)

currencies    (standalone master data)

products ───────────────────────────────── product_translations
  │  (OneToMany, cascade+eager)                 (ManyToOne)
  │
  ├── brand → brands (ManyToOne, nullable, SET NULL)
  │
  ├── primaryCategory → categories (ManyToOne, nullable, SET NULL)
  │
  ├── tax → taxes (ManyToOne, nullable, SET NULL)
  │
  └── product_variants (OneToMany, cascade)
```

---

## Enums

| Enum                 | Values                                                        |
| -------------------- | ------------------------------------------------------------- |
| `EntityStatus`       | `ACTIVE`, `INACTIVE`                                          |
| `UserStatus`         | `ACTIVE`, `INACTIVE`, `SUSPENDED`, `PENDING_VERIFICATION`     |
| `UserGender`         | `MALE`, `FEMALE`, `OTHER`, `PREFER_NOT_TO_SAY`                |
| `LanguageEnum`       | `en`, `kh`                                                    |
| `TaxType`            | `PERCENTAGE`, `FIXED`                                         |
| `CategoryType`       | `PRODUCT`, `SERVICE`                                          |
| `ProductType`        | `SIMPLE`, `VARIABLE`                                          |
| `AttributeInputType` | `TEXT`, `SELECT`, `MULTISELECT`, `COLOR`, `BOOLEAN`, `NUMBER` |
| `AttributeScope`     | `PRODUCT`, `VARIANT`                                          |

---
