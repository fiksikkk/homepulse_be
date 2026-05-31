import { Global, Module } from '@nestjs/common';

import { HttpChecker } from '../../integrations/http/http.checker';
import { PingChecker } from '../../integrations/ping/ping.checker';
import { TcpChecker } from '../../integrations/tcp/tcp.checker';
import { MonitoringController } from './monitoring.controller';
import { MonitoringService } from './monitoring.service';
import { MonitoringState } from './monitoring.state';
import { RealtimeController } from '../realtime/realtime.controller';

@Global()
@Module({
  controllers: [MonitoringController, RealtimeController],
  providers: [
    MonitoringService,
    MonitoringState,
    PingChecker,
    HttpChecker,
    TcpChecker,
  ],
  exports: [MonitoringService, MonitoringState],
})
export class MonitoringModule {}
