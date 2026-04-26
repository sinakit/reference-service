import { Global, Module } from '@nestjs/common';
import { TypeOrmModule as OrmModule } from '@nestjs/typeorm';

import * as Entities from '@entities';
import * as Repositories from '@repositories';

import { TypeOrmConfigService } from './typeorm.service';

const repos = Object.values(Repositories);

@Global()
@Module({
  imports: [
    OrmModule.forRootAsync({ useClass: TypeOrmConfigService }),
    OrmModule.forFeature(Object.values(Entities))
  ],
  providers: repos,
  exports: [OrmModule, ...repos]
})
export class TypeOrmModule {}