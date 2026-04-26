# Reference Integrity Service - ERD and Flow Planning

## 1. Purpose

Reference Integrity Service solves a common microservice problem: one service owns reference/master data, but another service uses that reference ID.

Example:

```txt
System Setting Service owns Category.
Asset Service owns Asset.
Asset stores categoryId from System Setting Service.
```

Because each microservice owns its own database, we cannot use normal database foreign keys across services.

So before System Setting Service deletes a Category, it must check whether another service is still using that Category.

Main rule:

```txt
If reference data is still used by another service:
  block delete
  allow inactive/archive instead

If reference data is not used:
  allow delete
```

Example:

```txt
Category cat_001 is used by 25 assets
→ cannot delete category
→ can inactive category

Category cat_999 is used by 0 records
→ can delete category
```

---

## 2. Service Ownership

### System Setting Service

Owns reference/master data.

Examples:

```txt
categories
brands
payment_methods
currencies
tax_rates
locations
departments
positions
customer_groups
```

### Asset Service

Owns asset records.

Example:

```txt
assets.categoryId references category.id from System Setting Service
```

Important:

```txt
asset.categoryId is not a database foreign key.
It is an external reference ID.
```

### Reference Integrity Service

Owns cross-service reference usage tracking.

It answers:

```txt
Can this reference be deleted?
Who is using this reference?
How many records are using this reference?
```

---

## 3. Recommended Entity Count

For Phase 1, create only one entity:

```txt
ReferenceUsageEntity
```

Do not create a summary table yet.

Reason:

```txt
For the first version, we can count active usage directly from reference_usages.
```

Optional future entity:

```txt
ReferenceUsageSummaryEntity
```

Only add this later if the usage table becomes very large and delete checks need optimization.

---

## 4. ERD

### Reference Integrity Service Database

```txt
reference_usages
----------------
id PK
reference_type
reference_id
used_by_service
used_by_entity
used_by_entity_id
usage_status
metadata
created_at
updated_at
released_at
```

---

## 5. Entity: ReferenceUsageEntity

### Table Name

```txt
reference_usages
```

### Columns

| Column            |      Type | Required | Description                                             |
| ----------------- | --------: | -------: | ------------------------------------------------------- |
| id                |      uuid |      Yes | Primary key                                             |
| reference_type    |   varchar |      Yes | Type of reference data, example: CATEGORY               |
| reference_id      |   varchar |      Yes | ID of reference record from owner service               |
| used_by_service   |   varchar |      Yes | Service that uses the reference, example: ASSET_SERVICE |
| used_by_entity    |   varchar |      Yes | Entity/table that uses the reference, example: ASSET    |
| used_by_entity_id |   varchar |      Yes | ID of the record that uses the reference                |
| usage_status      |      enum |      Yes | ACTIVE or RELEASED                                      |
| metadata          |     jsonb |       No | Optional display/debug data                             |
| created_at        | timestamp |      Yes | Created date                                            |
| updated_at        | timestamp |      Yes | Updated date                                            |
| released_at       | timestamp |       No | Date usage was released                                 |

---

## 6. Recommended Enums

### ReferenceType

```ts
export enum ReferenceType {
  CATEGORY = 'CATEGORY',
  BRAND = 'BRAND',
  PAYMENT_METHOD = 'PAYMENT_METHOD',
  CURRENCY = 'CURRENCY',
  TAX_RATE = 'TAX_RATE',
  LOCATION = 'LOCATION',
  CUSTOMER_GROUP = 'CUSTOMER_GROUP',
  STORE = 'STORE',
  DEPARTMENT = 'DEPARTMENT',
  POSITION = 'POSITION'
}
```

### ReferenceUsageStatus

```ts
export enum ReferenceUsageStatus {
  ACTIVE = 'ACTIVE',
  RELEASED = 'RELEASED'
}
```

### UsedByService

```ts
export enum UsedByService {
  ASSET_SERVICE = 'ASSET_SERVICE',
  PRODUCT_SERVICE = 'PRODUCT_SERVICE',
  SALE_SERVICE = 'SALE_SERVICE',
  CUSTOMER_SERVICE = 'CUSTOMER_SERVICE',
  INVENTORY_SERVICE = 'INVENTORY_SERVICE'
}
```

### UsedByEntity

```ts
export enum UsedByEntity {
  ASSET = 'ASSET',
  PRODUCT = 'PRODUCT',
  SALE = 'SALE',
  CUSTOMER = 'CUSTOMER',
  INVENTORY_ITEM = 'INVENTORY_ITEM'
}
```

---

## 7. Constraints and Indexes

### Unique Constraint

Prevent duplicate usage record for the same reference and same used record.

```sql
UNIQUE (
  reference_type,
  reference_id,
  used_by_service,
  used_by_entity,
  used_by_entity_id
)
```

Meaning:

```txt
One asset should register usage for the same category only once.
```

Example:

```txt
CATEGORY cat_001 used by ASSET_SERVICE / ASSET / asset_1001
```

should not be duplicated.

---

### Recommended Index 1: Delete Check Lookup

```sql
CREATE INDEX idx_reference_usage_lookup
ON reference_usages (
  reference_type,
  reference_id,
  usage_status
);
```

Used for:

```txt
Check whether CATEGORY cat_001 has active usage.
```

---

### Recommended Index 2: Used Record Lookup

```sql
CREATE INDEX idx_reference_usage_used_by
ON reference_usages (
  used_by_service,
  used_by_entity,
  used_by_entity_id
);
```

Used for:

```txt
Release all usage of ASSET asset_1001.
```

---

## 8. Example Usage Records

### Active Usage

```json
{
  "id": "usage_001",
  "referenceType": "CATEGORY",
  "referenceId": "cat_001",
  "usedByService": "ASSET_SERVICE",
  "usedByEntity": "ASSET",
  "usedByEntityId": "asset_1001",
  "usageStatus": "ACTIVE",
  "metadata": {
    "assetNo": "AST-0001",
    "assetName": "MacBook Pro"
  },
  "createdAt": "2026-04-26T10:00:00Z",
  "updatedAt": "2026-04-26T10:00:00Z",
  "releasedAt": null
}
```

### Released Usage

```json
{
  "id": "usage_001",
  "referenceType": "CATEGORY",
  "referenceId": "cat_001",
  "usedByService": "ASSET_SERVICE",
  "usedByEntity": "ASSET",
  "usedByEntityId": "asset_1001",
  "usageStatus": "RELEASED",
  "metadata": {
    "assetNo": "AST-0001",
    "assetName": "MacBook Pro"
  },
  "createdAt": "2026-04-26T10:00:00Z",
  "updatedAt": "2026-04-26T10:10:00Z",
  "releasedAt": "2026-04-26T10:10:00Z"
}
```

---

## 9. Main Flow: Delete Category Protection

### Scenario

User wants to delete Category `cat_001`.

But Asset Service has assets still using this category.

Expected result:

```txt
System Setting Service must block delete.
```

---

### Flow Steps

```txt
1. User clicks delete category in System Setting UI.

2. System Setting Service receives request:
   DELETE /categories/cat_001

3. System Setting Service calls Reference Integrity Service:
   GET /reference-usages/check-delete?referenceType=CATEGORY&referenceId=cat_001

4. Reference Integrity Service counts active usage:

   reference_type = CATEGORY
   reference_id = cat_001
   usage_status = ACTIVE

5. If active usage count > 0:
   Reference Integrity Service returns canDelete = false.

6. System Setting Service blocks delete.

7. UI shows message:
   Cannot delete this category because it is still used by assets.

8. User may inactive/archive the category instead.
```

---

### Flow Diagram

```txt
User
 |
 | Click delete Category
 v
System Setting Service
 |
 | Check delete permission
 | referenceType = CATEGORY
 | referenceId = cat_001
 v
Reference Integrity Service
 |
 | Count active usage
 v
reference_usages table
 |
 | Found active usage
 v
Reference Integrity Service
 |
 | Return canDelete = false
 v
System Setting Service
 |
 | Block delete
 v
User
```

---

## 10. API Design

### 10.1 Register Usage

Used when another service starts using a reference.

Example:

```txt
Asset Service creates an asset with category.
```

Endpoint:

```http
POST /reference-usages/register
```

Request:

```json
{
  "referenceType": "CATEGORY",
  "referenceId": "cat_001",
  "usedByService": "ASSET_SERVICE",
  "usedByEntity": "ASSET",
  "usedByEntityId": "asset_1001",
  "metadata": {
    "assetNo": "AST-0001",
    "assetName": "MacBook Pro"
  }
}
```

Expected behavior:

```txt
If usage does not exist:
  create ACTIVE usage.

If usage already exists and status is RELEASED:
  update to ACTIVE and clear releasedAt.

If usage already exists and status is ACTIVE:
  do nothing and return success.
```

Response:

```json
{
  "success": true,
  "message": "Reference usage registered successfully."
}
```

---

### 10.2 Release Usage

Used when another service no longer uses a reference.

Examples:

```txt
Asset is deleted.
Asset changes category.
Asset is archived and should no longer count as active usage.
```

Endpoint:

```http
POST /reference-usages/release
```

Request:

```json
{
  "referenceType": "CATEGORY",
  "referenceId": "cat_001",
  "usedByService": "ASSET_SERVICE",
  "usedByEntity": "ASSET",
  "usedByEntityId": "asset_1001"
}
```

Expected behavior:

```txt
Find usage by:
  referenceType
  referenceId
  usedByService
  usedByEntity
  usedByEntityId

If usage exists:
  set usageStatus = RELEASED
  set releasedAt = current timestamp

If usage does not exist:
  return success or ignore silently
```

Response:

```json
{
  "success": true,
  "message": "Reference usage released successfully."
}
```

---

### 10.3 Check Delete

Used by owner service before deleting reference data.

Example:

```txt
System Setting Service checks before deleting Category.
```

Endpoint:

```http
GET /reference-usages/check-delete?referenceType=CATEGORY&referenceId=cat_001
```

Response when delete is allowed:

```json
{
  "canDelete": true,
  "referenceType": "CATEGORY",
  "referenceId": "cat_001",
  "totalUsage": 0,
  "usages": [],
  "message": "Reference can be deleted."
}
```

Response when delete is blocked:

```json
{
  "canDelete": false,
  "referenceType": "CATEGORY",
  "referenceId": "cat_001",
  "totalUsage": 25,
  "usages": [
    {
      "usedByService": "ASSET_SERVICE",
      "usedByEntity": "ASSET",
      "activeCount": 25
    }
  ],
  "message": "Reference is still used by other services."
}
```

---

### 10.4 Get Usage Detail

Used by UI to show which records use this reference.

Endpoint:

```http
GET /reference-usages?referenceType=CATEGORY&referenceId=cat_001
```

Response:

```json
{
  "items": [
    {
      "referenceType": "CATEGORY",
      "referenceId": "cat_001",
      "usedByService": "ASSET_SERVICE",
      "usedByEntity": "ASSET",
      "usedByEntityId": "asset_1001",
      "usageStatus": "ACTIVE",
      "metadata": {
        "assetNo": "AST-0001",
        "assetName": "MacBook Pro"
      }
    }
  ]
}
```

---

## 11. System Setting Service Delete Logic

When deleting category:

```ts
async deleteCategory(categoryId: string) {
  const result = await referenceIntegrityClient.checkDelete({
    referenceType: 'CATEGORY',
    referenceId: categoryId,
  });

  if (!result.canDelete) {
    throw new BadRequestException(
      `Cannot delete this category because it is still used by ${result.totalUsage} record(s).`
    );
  }

  await this.categoryRepository.softDelete(categoryId);

  return {
    success: true,
    message: 'Category deleted successfully.',
  };
}
```

---

## 12. Asset Service Usage Logic

### 12.1 When Create Asset

```txt
1. Validate category exists in System Setting Service.
2. Save asset.
3. Register usage in Reference Integrity Service.
```

Pseudo-code:

```ts
async createAsset(dto: CreateAssetDto) {
  await systemSettingClient.validateReference({
    referenceType: 'CATEGORY',
    referenceId: dto.categoryId,
  });

  const asset = await this.assetRepository.save({
    name: dto.name,
    categoryId: dto.categoryId,
  });

  await referenceIntegrityClient.registerUsage({
    referenceType: 'CATEGORY',
    referenceId: dto.categoryId,
    usedByService: 'ASSET_SERVICE',
    usedByEntity: 'ASSET',
    usedByEntityId: asset.id,
    metadata: {
      assetNo: asset.assetNo,
      assetName: asset.name,
    },
  });

  return asset;
}
```

---

### 12.2 When Update Asset Category

```txt
1. Find existing asset.
2. Compare old categoryId and new categoryId.
3. If category changed:
   - validate new category exists
   - update asset
   - release old category usage
   - register new category usage
```

Pseudo-code:

```ts
async updateAssetCategory(assetId: string, newCategoryId: string) {
  const asset = await this.assetRepository.findOneByOrFail({ id: assetId });

  const oldCategoryId = asset.categoryId;

  if (oldCategoryId === newCategoryId) {
    return asset;
  }

  await systemSettingClient.validateReference({
    referenceType: 'CATEGORY',
    referenceId: newCategoryId,
  });

  asset.categoryId = newCategoryId;
  await this.assetRepository.save(asset);

  await referenceIntegrityClient.releaseUsage({
    referenceType: 'CATEGORY',
    referenceId: oldCategoryId,
    usedByService: 'ASSET_SERVICE',
    usedByEntity: 'ASSET',
    usedByEntityId: asset.id,
  });

  await referenceIntegrityClient.registerUsage({
    referenceType: 'CATEGORY',
    referenceId: newCategoryId,
    usedByService: 'ASSET_SERVICE',
    usedByEntity: 'ASSET',
    usedByEntityId: asset.id,
    metadata: {
      assetNo: asset.assetNo,
      assetName: asset.name,
    },
  });

  return asset;
}
```

---

### 12.3 When Delete Asset

```txt
1. Find asset.
2. Soft delete asset.
3. Release category usage.
```

Pseudo-code:

```ts
async deleteAsset(assetId: string) {
  const asset = await this.assetRepository.findOneByOrFail({ id: assetId });

  await this.assetRepository.softDelete(assetId);

  await referenceIntegrityClient.releaseUsage({
    referenceType: 'CATEGORY',
    referenceId: asset.categoryId,
    usedByService: 'ASSET_SERVICE',
    usedByEntity: 'ASSET',
    usedByEntityId: asset.id,
  });

  return {
    success: true,
    message: 'Asset deleted successfully.',
  };
}
```

---

## 13. UI Planning

### Category List Page Actions

Recommended actions:

```txt
Create
Edit
Inactive
Archive
Delete
View Usage
```

### Delete Button Behavior

When user clicks delete:

```txt
1. Show confirmation popup.
2. If user confirms, call delete API.
3. Backend checks Reference Integrity Service.
4. If delete is blocked, show usage message.
```

Example message:

```txt
Cannot delete this category because it is used by 25 assets.
Please inactive this category instead.
```

### View Usage Modal

Show table:

| Service       | Entity | Record ID  | Display Name            |
| ------------- | ------ | ---------- | ----------------------- |
| Asset Service | Asset  | asset_1001 | AST-0001 - MacBook Pro  |
| Asset Service | Asset  | asset_1002 | AST-0002 - Dell Monitor |

Data comes from:

```http
GET /reference-usages?referenceType=CATEGORY&referenceId=cat_001
```

---

## 14. Important Business Rules

### Rule 1: Used reference cannot be deleted

```txt
If active usage count > 0:
  block delete
```

### Rule 2: Used reference can be inactive

```txt
If category is used by asset:
  allow status change to INACTIVE
  do not allow DELETE
```

### Rule 3: Inactive reference cannot be selected for new records

```txt
When creating new Asset:
  only show ACTIVE categories
```

### Rule 4: Existing records can still display inactive reference

```txt
Old Asset can still show inactive Category name.
```

### Rule 5: Every service must register and release usage correctly

```txt
When a service starts using reference:
  register usage

When a service stops using reference:
  release usage
```

---

## 15. Recommended Development Plan

### Phase 1: Reference Integrity Service

```txt
1. Create ReferenceUsageEntity.
2. Create ReferenceType enum.
3. Create ReferenceUsageStatus enum.
4. Create UsedByService enum.
5. Create UsedByEntity enum.
6. Create RegisterReferenceUsageDto.
7. Create ReleaseReferenceUsageDto.
8. Create CheckDeleteReferenceDto or query params.
9. Create ReferenceUsageRepository.
10. Create ReferenceUsageService.
11. Create ReferenceUsageController.
```

### Phase 2: Integrate with Asset Service

```txt
1. On asset create, register category usage.
2. On asset category update, release old usage and register new usage.
3. On asset delete, release category usage.
```

### Phase 3: Integrate with System Setting Service

```txt
1. Before deleting category, call Reference Integrity Service.
2. If canDelete = false, block delete.
3. If canDelete = true, allow soft delete.
4. Add inactive/archive option for used categories.
```

### Phase 4: UI

```txt
1. Show Delete button.
2. Show Inactive button.
3. Show View Usage button.
4. Show blocked-delete message.
5. Show usage detail modal/table.
```

---

## 16. Final Copilot Instruction

Build a NestJS + TypeORM module named `reference-usage` for Reference Integrity Service.

Create one main entity:

```txt
ReferenceUsageEntity
```

Use table:

```txt
reference_usages
```

The module must support:

```txt
1. Register reference usage
2. Release reference usage
3. Check whether reference can be deleted
4. List reference usage details
```

Use these enums:

```txt
ReferenceType
ReferenceUsageStatus
UsedByService
UsedByEntity
```

Main delete rule:

```txt
A reference can be deleted only when there is no ACTIVE usage for that referenceType and referenceId.
```

For Phase 1, do not create `reference_usage_summaries`.

Count directly from `reference_usages`.
