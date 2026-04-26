import { Injectable } from '@nestjs/common';
import { TypeOrmModuleOptions, TypeOrmOptionsFactory } from '@nestjs/typeorm';

import { ConfigService } from '@lib/configs';

import { TypeOrmConfig } from './typeorm.dto';

@Injectable()
export class TypeOrmConfigService implements TypeOrmOptionsFactory {
  constructor(private readonly configService: ConfigService) {}

  createTypeOrmOptions(): TypeOrmModuleOptions {
    const config = this.configService.validate('TypeOrmModule', TypeOrmConfig);
    return {
      type: (config.DB_CONNECTION || 'postgres') as any,
      host: config.DB_HOST,
      port: config.DB_PORT,
      username: config.DB_USERNAME,
      password: config.DB_PASSWORD,
      database: config.DB_SCHEMA,
      logging: config.DB_LOGGING,
      autoLoadEntities: true,
      synchronize: config.DB_SYNC
    };
  }
}
