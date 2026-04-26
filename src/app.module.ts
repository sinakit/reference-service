import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';

import { LoggingInterceptor } from '@common';

// Lib modules
import { ConfigModule } from '@lib/configs';
import { I18NextModule } from '@lib/i18next';
import { IORedisModule } from '@lib/ioredis';

// API modules
import { ApiModule } from '@api/api.module';
import { EventsModule } from '@events';
import { LoggerModule } from '@lib/logger/logger.module';
import { TypeOrmModule } from '@lib/typeorm';

@Module({
  imports: [
    // Core lib modules
    ConfigModule,
    I18NextModule,
    IORedisModule,
    LoggerModule,

    // API modules
    ApiModule,

    // WebSocket
    EventsModule,
    TypeOrmModule
  ],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor }
  ]
})
export class AppModule {}
