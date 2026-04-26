import { Test, TestingModule } from '@nestjs/testing';

import { T } from '@common';

import { CheckDeleteQueryDto, QueryReferenceUsageDto, RegisterReferenceUsageDto, ReleaseReferenceUsageDto } from './dto/reference-usage.input.dto';
import { CheckDeleteResponseModel, ReferenceUsageModel, UsageSummaryModel } from './dto/reference-usage.model.dto';
import { ReferenceUsagesController } from './reference-usages.controller';
import { ReferenceUsagesService } from './reference-usages.service';

const mockService = {
  register: jest.fn(),
  release: jest.fn(),
  checkDelete: jest.fn(),
  findAll: jest.fn()
};

const registerDto: RegisterReferenceUsageDto = {
  referenceType: T.ReferenceType.CATEGORY,
  referenceId: 'cat_001',
  usedByService: T.UsedByService.ASSET_SERVICE,
  usedByEntity: T.UsedByEntity.ASSET,
  usedByEntityId: 'asset_001'
};

const releaseDto: ReleaseReferenceUsageDto = {
  referenceType: T.ReferenceType.CATEGORY,
  referenceId: 'cat_001',
  usedByService: T.UsedByService.ASSET_SERVICE,
  usedByEntity: T.UsedByEntity.ASSET,
  usedByEntityId: 'asset_001'
};

const mockUsageRecord: ReferenceUsageModel = {
  id: 'uuid-1',
  referenceType: T.ReferenceType.CATEGORY,
  referenceId: 'cat_001',
  usedByService: T.UsedByService.ASSET_SERVICE,
  usedByEntity: T.UsedByEntity.ASSET,
  usedByEntityId: 'asset_001',
  usageStatus: T.ReferenceUsageStatus.ACTIVE,
  metadata: null,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  releasedAt: null
};

describe('ReferenceUsagesController', () => {
  let controller: ReferenceUsagesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReferenceUsagesController],
      providers: [{ provide: ReferenceUsagesService, useValue: mockService }]
    }).compile();

    controller = module.get<ReferenceUsagesController>(ReferenceUsagesController);
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should call service.register and return successResponse(null)', async () => {
      mockService.register.mockResolvedValue(undefined);

      const result = await controller.register(registerDto);

      expect(mockService.register).toHaveBeenCalledWith(registerDto);
      expect(result).toMatchObject({ message: 'success', data: null });
    });
  });

  describe('release', () => {
    it('should call service.release and return successResponse(null)', async () => {
      mockService.release.mockResolvedValue(undefined);

      const result = await controller.release(releaseDto);

      expect(mockService.release).toHaveBeenCalledWith(releaseDto);
      expect(result).toMatchObject({ message: 'success', data: null });
    });
  });

  describe('checkDelete', () => {
    it('should return canDelete true when there are no active usages', async () => {
      const query: CheckDeleteQueryDto = {
        referenceType: T.ReferenceType.CATEGORY,
        referenceId: 'cat_001'
      };

      const serviceResult: CheckDeleteResponseModel = {
        canDelete: true,
        referenceType: T.ReferenceType.CATEGORY,
        referenceId: 'cat_001',
        totalUsage: 0,
        usages: [],
        message: 'Reference can be deleted.'
      };

      mockService.checkDelete.mockResolvedValue(serviceResult);

      const result = await controller.checkDelete(query);

      expect(mockService.checkDelete).toHaveBeenCalledWith(query);
      expect(result).toMatchObject({ message: 'success', data: serviceResult });
    });

    it('should return canDelete false when active usages exist', async () => {
      const query: CheckDeleteQueryDto = {
        referenceType: T.ReferenceType.CATEGORY,
        referenceId: 'cat_001'
      };

      const summary: UsageSummaryModel = {
        usedByService: T.UsedByService.ASSET_SERVICE,
        usedByEntity: T.UsedByEntity.ASSET,
        activeCount: 3
      };

      const serviceResult: CheckDeleteResponseModel = {
        canDelete: false,
        referenceType: T.ReferenceType.CATEGORY,
        referenceId: 'cat_001',
        totalUsage: 3,
        usages: [summary],
        message: 'Reference is still used by other services.'
      };

      mockService.checkDelete.mockResolvedValue(serviceResult);

      const result = await controller.checkDelete(query);

      expect(mockService.checkDelete).toHaveBeenCalledWith(query);
      expect(result).toMatchObject({ message: 'success', data: serviceResult });
      expect(result.data.canDelete).toBe(false);
      expect(result.data.totalUsage).toBe(3);
    });
  });

  describe('findAll', () => {
    it('should return paginated response', async () => {
      const query = Object.assign(new QueryReferenceUsageDto(), {
        referenceType: T.ReferenceType.CATEGORY,
        referenceId: 'cat_001',
        page: 1,
        limit: 10
      });

      mockService.findAll.mockResolvedValue({ data: [mockUsageRecord], total: 1 });

      const result = await controller.findAll(query);

      expect(mockService.findAll).toHaveBeenCalledWith(query);
      expect(result).toMatchObject({
        message: 'success',
        data: [mockUsageRecord],
        meta: expect.objectContaining({ totalItems: 1, itemsPerPage: 10 })
      });
    });

    it('should return empty paginated response when no records exist', async () => {
      const query = Object.assign(new QueryReferenceUsageDto(), {
        referenceType: T.ReferenceType.CATEGORY,
        referenceId: 'cat_999',
        page: 1,
        limit: 10
      });

      mockService.findAll.mockResolvedValue({ data: [], total: 0 });

      const result = await controller.findAll(query);

      expect(result).toMatchObject({
        message: 'success',
        data: [],
        meta: expect.objectContaining({ totalItems: 0, itemCount: 0 })
      });
    });
  });
});
