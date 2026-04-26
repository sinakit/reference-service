import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';

import { PaginationDto, T } from '@common';

export class RegisterReferenceUsageDto {
  @ApiProperty({ enum: T.ReferenceType })
  @IsEnum(T.ReferenceType)
  referenceType!: T.ReferenceType;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  referenceId!: string;

  @ApiProperty({ enum: T.UsedByService })
  @IsEnum(T.UsedByService)
  usedByService!: T.UsedByService;

  @ApiProperty({ enum: T.UsedByEntity })
  @IsEnum(T.UsedByEntity)
  usedByEntity!: T.UsedByEntity;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  usedByEntityId!: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

export class ReleaseReferenceUsageDto {
  @ApiProperty({ enum: T.ReferenceType })
  @IsEnum(T.ReferenceType)
  referenceType!: T.ReferenceType;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  referenceId!: string;

  @ApiProperty({ enum: T.UsedByService })
  @IsEnum(T.UsedByService)
  usedByService!: T.UsedByService;

  @ApiProperty({ enum: T.UsedByEntity })
  @IsEnum(T.UsedByEntity)
  usedByEntity!: T.UsedByEntity;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  usedByEntityId!: string;
}

export class QueryReferenceUsageDto extends PaginationDto {
  @ApiProperty({ enum: T.ReferenceType })
  @IsEnum(T.ReferenceType)
  referenceType!: T.ReferenceType;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  referenceId!: string;
}

export class CheckDeleteQueryDto {
  @ApiProperty({ enum: T.ReferenceType })
  @IsEnum(T.ReferenceType)
  referenceType!: T.ReferenceType;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  referenceId!: string;
}
