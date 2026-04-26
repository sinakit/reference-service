import { Injectable } from '@nestjs/common';

import { T } from '@common';
import { ReferenceUsageRepository } from '@repositories';

import { CheckDeleteQueryDto, QueryReferenceUsageDto, RegisterReferenceUsageDto, ReleaseReferenceUsageDto } from './dto/reference-usage.input.dto';
import { CheckDeleteResponseModel } from './dto/reference-usage.model.dto';

@Injectable()
export class ReferenceUsagesService {
  constructor(private readonly referenceUsageRepo: ReferenceUsageRepository) {}

  async register(dto: RegisterReferenceUsageDto): Promise<void> {
    const existing = await this.referenceUsageRepo.$findByUniqueKey(
      dto.referenceType,
      dto.referenceId,
      dto.usedByService,
      dto.usedByEntity,
      dto.usedByEntityId
    );

    if (!existing) {
      await this.referenceUsageRepo.save(
        this.referenceUsageRepo.create({
          referenceType: dto.referenceType,
          referenceId: dto.referenceId,
          usedByService: dto.usedByService,
          usedByEntity: dto.usedByEntity,
          usedByEntityId: dto.usedByEntityId,
          usageStatus: T.ReferenceUsageStatus.ACTIVE,
          metadata: dto.metadata ?? null
        })
      );
      return;
    }

    if (existing.usageStatus === T.ReferenceUsageStatus.RELEASED) {
      existing.usageStatus = T.ReferenceUsageStatus.ACTIVE;
      existing.releasedAt = null;
      if (dto.metadata !== undefined) existing.metadata = dto.metadata;
      await this.referenceUsageRepo.save(existing);
    }
    // ACTIVE → no-op
  }

  async release(dto: ReleaseReferenceUsageDto): Promise<void> {
    const existing = await this.referenceUsageRepo.$findByUniqueKey(
      dto.referenceType,
      dto.referenceId,
      dto.usedByService,
      dto.usedByEntity,
      dto.usedByEntityId
    );

    if (!existing) return;

    await this.referenceUsageRepo.update(existing.id, {
      usageStatus: T.ReferenceUsageStatus.RELEASED,
      releasedAt: new Date()
    });
  }

  async checkDelete(query: CheckDeleteQueryDto): Promise<CheckDeleteResponseModel> {
    const [totalUsage, usages] = await Promise.all([
      this.referenceUsageRepo.$countActiveUsage(query.referenceType, query.referenceId),
      this.referenceUsageRepo.$findActiveUsageSummary(query.referenceType, query.referenceId)
    ]);

    const canDelete = totalUsage === 0;

    return {
      canDelete,
      referenceType: query.referenceType,
      referenceId: query.referenceId,
      totalUsage,
      usages,
      message: canDelete ? 'Reference can be deleted.' : 'Reference is still used by other services.'
    };
  }

  findAll(query: QueryReferenceUsageDto) {
    return this.referenceUsageRepo.$findAndCountAll(
      query.referenceType,
      query.referenceId,
      query.page,
      query.limit,
      query.getOffset
    );
  }

  // ── Private ───────────────────────────────────────────────────────────────
}
