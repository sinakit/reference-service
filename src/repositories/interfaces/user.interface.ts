import { T } from '@common';

export interface FindAllUsersOpt {
  username?: string;
  storeId?: number;
  userStatus?: T.UserStatus;
}
