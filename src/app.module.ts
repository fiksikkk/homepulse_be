import { Module } from '@nestjs/common';

import { AppConfigModule } from './common/config/app-config.module';
import { HealthModule } from './modules/health/health.module';
import { MonitoringModule } from './modules/monitoring/monitoring.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { TelegramModule } from './modules/telegram/telegram.module';

@Module({
  imports: [
    AppConfigModule,
    HealthModule,
    MonitoringModule,
    RealtimeModule,
    TelegramModule,
  ],
})
export class AppModule {}
