import { Global, Module } from '@nestjs/common';

import { HttpChecker } from '../../integrations/http/http.checker';
import { MonitorConfigStore } from '../../infrastructure/persistence/monitor-config.store';
import { MonitorGroupRepository } from '../../infrastructure/persistence/monitor-group.repository';
import { MonitorRepository } from '../../infrastructure/persistence/monitor.repository';
import { PingChecker } from '../../integrations/ping/ping.checker';
import { TcpChecker } from '../../integrations/tcp/tcp.checker';
import { MonitorAdminController } from './monitor-admin.controller';
import { MonitorAdminService } from './monitor-admin.service';
import { MonitorConfigService } from './monitor-config.service';
import { MonitoringController } from './monitoring.controller';
import { MonitoringService } from './monitoring.service';
import { MonitoringState } from './monitoring.state';
import { PrivateMonitoringController } from './private-monitoring.controller';
import { RealtimeController } from '../realtime/realtime.controller';

@Global()
@Module({
  controllers: [
    MonitoringController,
    PrivateMonitoringController,
    MonitorAdminController,
    RealtimeController,
  ],
  providers: [
    MonitoringService,
    MonitorAdminService,
    MonitorConfigService,
    MonitorConfigStore,
    MonitorGroupRepository,
    MonitorRepository,
    MonitoringState,
    PingChecker,
    HttpChecker,
    TcpChecker,
  ],
  exports: [MonitoringService, MonitoringState],
})
export class MonitoringModule {}
