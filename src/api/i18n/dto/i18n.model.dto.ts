import { ApiProperty } from '@nestjs/swagger';
import { T } from '@common';

export class LanguageModel {
  @ApiProperty({ enum: T.LanguageEnum, example: 'en' })
  key!: T.Language;

  @ApiProperty({ example: 'English' })
  label!: string;

  @ApiProperty({ example: '🇺🇸' })
  flag!: string;
}
