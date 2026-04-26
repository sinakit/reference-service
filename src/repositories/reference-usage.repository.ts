import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { T } from '@common';
import { ReferenceUsageEntity } from '@entities';
import { BaseRepository } from '@lib/typeorm/base.repository';

@Injectable()
export class ReferenceUsageRepository extends BaseRepository<ReferenceUsageEntity> {
  constructor(dataSource: DataSource) {
    super(ReferenceUsageEntity, dataSource.createEntityManager());
  }

  $findByUniqueKey(
    referenceType: T.ReferenceType,
    referenceId: string,
    usedByService: T.UsedByService,
    usedByEntity: T.UsedByEntity,
    usedByEntityId: string
  ): Promise<ReferenceUsageEntity | null> {
    return this.findOne({ where: { referenceType, referenceId, usedByService, usedByEntity, usedByEntityId } });
  }

  $countActiveUsage(referenceType: T.ReferenceType, referenceId: string): Promise<number> {
    return this.count({ where: { referenceType, referenceId, usageStatus: T.ReferenceUsageStatus.ACTIVE } });
  }

  async $findActiveUsageSummary(
    referenceType: T.ReferenceType,
    referenceId: string
  ): Promise<{ usedByService: string; usedByEntity: string; activeCount: number }[]> {
    const rows = await this.createQueryBuilder('ru')
      .select('ru.usedByService', 'usedByService')
      .addSelect('ru.usedByEntity', 'usedByEntity')
      .addSelect('COUNT(*)', 'activeCount')
      .where('ru.referenceType = :referenceType', { referenceType })
      .andWhere('ru.referenceId = :referenceId', { referenceId })
      .andWhere('ru.usageStatus = :status', { status: T.ReferenceUsageStatus.ACTIVE })
      .groupBy('ru.usedByService')
      .addGroupBy('ru.usedByEntity')
      .getRawMany();

    return rows.map(r => ({ ...r, activeCount: Number(r.activeCount) }));
  }

  async $findAndCountAll(
    referenceType: T.ReferenceType,
    referenceId: string,
    page: number,
    limit: number,
    offset: number
  ): Promise<{ data: ReferenceUsageEntity[]; total: number }> {
    const [data, total] = await this.findAndCount({
      where: { referenceType, referenceId },
      order: { createdAt: 'DESC' },
      skip: offset,
      take: limit
    });
    return { data, total };
  }
}
