import { tuple } from './base';

// Generic entity status used in BaseEntity
export enum EntityStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE'
}

export const RoleEnum = tuple('SUPER_ADMIN', 'ADMIN', 'USER');
export type RoleType = (typeof RoleEnum)[number];

export const StatusEnum = tuple('ACTIVE', 'INACTIVE', 'PENDING', 'SUSPENDED');
export type StatusType = (typeof StatusEnum)[number];

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
  PENDING_VERIFICATION = 'PENDING_VERIFICATION'
}

export enum UserGender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
  PREFER_NOT_TO_SAY = 'PREFER_NOT_TO_SAY'
}

// Todo enums
export enum TodoStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  ON_HOLD = 'ON_HOLD'
}

export enum TodoPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
  CRITICAL = 'CRITICAL'
}

export const LanguageEnum = tuple('en', 'kh');
export type Language = (typeof LanguageEnum)[number];

export const CurrencyEnum = tuple('USD', 'KHR');
export type Currency = (typeof CurrencyEnum)[number];

export enum AttributeInputType {
  TEXT = 'TEXT',
  SELECT = 'SELECT',
  MULTISELECT = 'MULTISELECT',
  COLOR = 'COLOR',
  BOOLEAN = 'BOOLEAN',
  NUMBER = 'NUMBER'
}

export enum AttributeScope {
  PRODUCT = 'PRODUCT',
  VARIANT = 'VARIANT'
}

export enum TodoCategory {
  PERSONAL = 'PERSONAL',
  WORK = 'WORK',
  PROJECT = 'PROJECT',
  MEETING = 'MEETING',
  RESEARCH = 'RESEARCH',
  BUG_FIX = 'BUG_FIX',
  FEATURE = 'FEATURE',
  OTHER = 'OTHER'
}

export enum TaxType {
  PERCENTAGE = 'PERCENTAGE', // tax calculated as a percentage of the price
  FIXED = 'FIXED'            // tax as a fixed amount
}

export enum CustomerGender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER'
}

export enum CategoryType {
  PRODUCT = 'PRODUCT',
  SERVICE = 'SERVICE'
}

export enum ProductType {
  SIMPLE = 'SIMPLE',     // single SKU, no variants
  VARIABLE = 'VARIABLE'  // multiple variants (size, color, etc.)
}

export enum StoreType {
  HQ = 'HQ',               // headquarters — owns stock, sends to branches
  WAREHOUSE = 'WAREHOUSE',  // storage location — not a POS sales point
  BRANCH = 'BRANCH',        // company-owned branch — receives from HQ
  FRANCHISE = 'FRANCHISE'   // franchise — buys wholesale from HQ (not internal transfer)
}

export enum EntryStatus {
  DRAFT = 'DRAFT',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export enum EntryType {
  INITIAL_STOCK = 'INITIAL_STOCK',             // first-time stock loading
  INTERNAL_PRODUCTION = 'INTERNAL_PRODUCTION', // staff-made goods added to stock
  MANUAL_STOCK_IN = 'MANUAL_STOCK_IN'          // general manual stock-in
}

export enum StockMovementType {
  TRANSFER_IN = 'TRANSFER_IN',       // received stock from a transfer
  TRANSFER_OUT = 'TRANSFER_OUT',     // sent stock via a transfer
  SALE = 'SALE',                     // sold at POS
  SALE_RETURN = 'SALE_RETURN',       // customer return
  ADJUSTMENT_IN = 'ADJUSTMENT_IN',   // manual positive adjustment
  ADJUSTMENT_OUT = 'ADJUSTMENT_OUT', // manual negative adjustment / write-off
  INITIAL = 'INITIAL',               // opening stock entry
  PURCHASE_IN = 'PURCHASE_IN',       // stock received from a purchase goods receipt
  STOCK_ENTRY_IN = 'STOCK_ENTRY_IN', // internal stock-in (no supplier)
  WHOLESALE_OUT = 'WHOLESALE_OUT'    // stock deducted from HQ when franchise purchase is completed
}

export enum TransferStatus {
  DRAFT = 'DRAFT',         // created, not yet submitted
  PENDING = 'PENDING',     // submitted, awaiting approval
  APPROVED = 'APPROVED',   // approved, ready to ship
  SHIPPED = 'SHIPPED',     // in transit
  RECEIVED = 'RECEIVED',   // destination confirmed receipt
  CANCELLED = 'CANCELLED'
}

export enum SessionStatus {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED'
}

export enum SaleStatus {
  DRAFT = 'DRAFT',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED'
}

export enum ReturnStatus {
  DRAFT = 'DRAFT',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export enum PurchaseStatus {
  DRAFT = 'DRAFT',
  CONFIRMED = 'CONFIRMED',
  APPROVED = 'APPROVED',
  SHIPPED = 'SHIPPED',
  PARTIALLY_RECEIVED = 'PARTIALLY_RECEIVED',
  RECEIVED = 'RECEIVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED'
}

export enum ReceiptStatus {
  DRAFT = 'DRAFT',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
  PATCH = 'PATCH',
  DELETE = 'DELETE'
}

export enum CustomerGroupRuleType {
  ORDER_COUNT = 'ORDER_COUNT',
  TOTAL_SPEND = 'TOTAL_SPEND'
}

export enum CustomerGroupPeriodType {
  YEAR = 'YEAR',
  LIFETIME = 'LIFETIME'
}

export enum ReferenceType {
  CATEGORY = 'CATEGORY'
}

export enum ReferenceUsageStatus {
  ACTIVE = 'ACTIVE',
  RELEASED = 'RELEASED'
}

export enum UsedByService {
  ASSET_SERVICE = 'ASSET_SERVICE'
}

export enum UsedByEntity {
  ASSET = 'ASSET'
}
