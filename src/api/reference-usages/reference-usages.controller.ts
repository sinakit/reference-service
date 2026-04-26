import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ApiPaginatedResponse, ApiSuccessResponse, Public, paginate, successResponse } from '@common';

import { CheckDeleteQueryDto, QueryReferenceUsageDto, RegisterReferenceUsageDto, ReleaseReferenceUsageDto } from './dto/reference-usage.input.dto';
import { CheckDeleteResponseModel, ReferenceUsageModel } from './dto/reference-usage.model.dto';
import { ReferenceUsagesService } from './reference-usages.service';

@ApiTags('reference-usages')
@Public()
@Controller('reference-usages')
export class ReferenceUsagesController {
  constructor(private readonly referenceUsagesService: ReferenceUsagesService) {}

  @Post('register')
  @ApiOperation({ operationId: 'registerReferenceUsage', summary: 'Register a reference usage' })
  async register(@Body() dto: RegisterReferenceUsageDto) {
    await this.referenceUsagesService.register(dto);
    return successResponse(null);
  }

  @Post('release')
  @ApiOperation({ operationId: 'releaseReferenceUsage', summary: 'Release a reference usage' })
  async release(@Body() dto: ReleaseReferenceUsageDto) {
    await this.referenceUsagesService.release(dto);
    return successResponse(null);
  }

  @Get('check-delete')
  @ApiOperation({ operationId: 'checkDeleteReferenceUsage', summary: 'Check whether a reference can be deleted' })
  @ApiSuccessResponse(CheckDeleteResponseModel)
  async checkDelete(@Query() query: CheckDeleteQueryDto) {
    const data = await this.referenceUsagesService.checkDelete(query);
    return successResponse(data);
  }

  @Get()
  @ApiOperation({ operationId: 'listReferenceUsages', summary: 'List usage records for a reference' })
  @ApiPaginatedResponse(ReferenceUsageModel)
  async findAll(@Query() query: QueryReferenceUsageDto) {
    const { data, total } = await this.referenceUsagesService.findAll(query);
    return paginate(data, total, query.page, query.limit);
  }
}
