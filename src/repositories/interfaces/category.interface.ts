import { T } from '@common';

export interface FindAllCategoriesOpt {
  search?: string;
  parentId?: number | null;
  status?: T.EntityStatus;
}
