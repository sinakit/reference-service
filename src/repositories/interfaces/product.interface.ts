import { T } from '@common';

export interface FindAllProductsOpt {
  search?: string;
  status?: T.EntityStatus;
  brandId?: number;
  primaryCategoryId?: number;
  productType?: T.ProductType;
}
