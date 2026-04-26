import { Public, T, successResponse } from '@common';
import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { LanguageModel } from './dto/i18n.model.dto';

const LANGUAGE_META: Record<T.Language, { label: string; flag: string }> = {
  en: { label: 'English', flag: '🇺🇸' },
  kh: { label: 'ភាសាខ្មែរ', flag: '🇰🇭' }
};

@ApiTags('i18n')
@Public()
@Controller('i18n')
export class I18nController {
  @Get('languages')
  @ApiOperation({ operationId: 'listLanguages', summary: 'Get list of available language keys' })
  listLanguages(): { data: LanguageModel[] } {
    const data: LanguageModel[] = T.LanguageEnum.map(key => ({ key, ...LANGUAGE_META[key] }));
    return successResponse(data);
  }
}
