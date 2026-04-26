import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from 'typeorm';

import { T } from '@common';

@Entity('reference_usages')
@Unique(['referenceType', 'referenceId', 'usedByService', 'usedByEntity', 'usedByEntityId'])
@Index('idx_reference_usage_lookup', ['referenceType', 'referenceId', 'usageStatus'])
@Index('idx_reference_usage_used_by', ['usedByService', 'usedByEntity', 'usedByEntityId'])
export class ReferenceUsageEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'enum', enum: T.ReferenceType })
  referenceType!: T.ReferenceType;

  @Column({ type: 'varchar' })
  referenceId!: string;

  @Column({ type: 'enum', enum: T.UsedByService })
  usedByService!: T.UsedByService;

  @Column({ type: 'enum', enum: T.UsedByEntity })
  usedByEntity!: T.UsedByEntity;

  @Column({ type: 'varchar' })
  usedByEntityId!: string;

  @Column({ type: 'enum', enum: T.ReferenceUsageStatus, default: T.ReferenceUsageStatus.ACTIVE })
  usageStatus!: T.ReferenceUsageStatus;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, unknown> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;

  @Column({ type: 'timestamptz', nullable: true })
  releasedAt?: Date | null;
}
