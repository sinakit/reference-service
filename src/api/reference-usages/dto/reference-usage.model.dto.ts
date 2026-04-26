import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { T } from '@common';

export class ReferenceUsageModel {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: T.ReferenceType })
  referenceType!: T.ReferenceType;

  @ApiProperty()
  referenceId!: string;

  @ApiProperty({ enum: T.UsedByService })
  usedByService!: T.UsedByService;

  @ApiProperty({ enum: T.UsedByEntity })
  usedByEntity!: T.UsedByEntity;

  @ApiProperty()
  usedByEntityId!: string;

  @ApiProperty({ enum: T.ReferenceUsageStatus })
  usageStatus!: T.ReferenceUsageStatus;

  @ApiPropertyOptional({ type: Object, nullable: true })
  metadata?: Record<string, unknown> | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiPropertyOptional({ nullable: true })
  releasedAt?: Date | null;
}

export class UsageSummaryModel {
  @ApiProperty()
  usedByService!: string;

  @ApiProperty()
  usedByEntity!: string;

  @ApiProperty()
  activeCount!: number;
}

export class CheckDeleteResponseModel {
  @ApiProperty()
  canDelete!: boolean;

  @ApiProperty({ enum: T.ReferenceType })
  referenceType!: T.ReferenceType;

  @ApiProperty()
  referenceId!: string;

  @ApiProperty()
  totalUsage!: number;

  @ApiProperty({ type: [UsageSummaryModel] })
  usages!: UsageSummaryModel[];

  @ApiProperty()
  message!: string;
}
