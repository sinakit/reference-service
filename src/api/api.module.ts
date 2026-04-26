import { Module } from '@nestjs/common';

import { I18nController } from './i18n/i18n.controller';
import { ReferenceUsagesController } from './reference-usages/reference-usages.controller';

import { ReferenceUsagesService } from './reference-usages/reference-usages.service';
import { ReferenceUsageRepository } from '@repositories';

@Module({
  controllers: [I18nController, ReferenceUsagesController],
  providers: [ReferenceUsagesService, ReferenceUsageRepository]
})
export class ApiModule { }
