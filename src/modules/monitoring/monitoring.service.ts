import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import { AppConfigService } from '../../common/config/app-config.service';
import {
  MonitorSnapshot,
  MonitorTarget,
  PublicOverviewSnapshot,
  OverviewSnapshot,
} from '../../common/config/app-config.types';
import { AsyncSemaphore } from '../../common/utils/async-semaphore';
import { HttpChecker } from '../../integrations/http/http.checker';
import { PingChecker } from '../../integrations/ping/ping.checker';
import { TcpChecker } from '../../integrations/tcp/tcp.checker';
import { RealtimeService } from '../realtime/realtime.service';
import { TelegramService } from '../telegram/telegram.service';
import { MonitorConfigService } from './monitor-config.service';
import { MonitoringState } from './monitoring.state';

@Injectable()
export class MonitoringService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MonitoringService.name);
  private readonly semaphore: AsyncSemaphore;
  private readonly monitoringConfig;
  private targets: MonitorTarget[] = [];
  private readonly activeChecks = new Set<string>();
  private readonly timers: NodeJS.Timeout[] = [];

  constructor(
    private readonly configService: AppConfigService,
    private readonly state: MonitoringState,
    private readonly pingChecker: PingChecker,
    private readonly httpChecker: HttpChecker,
    private readonly tcpChecker: TcpChecker,
    private readonly realtimeService: RealtimeService,
    private readonly telegramService: TelegramService,
    private readonly monitorConfigService: MonitorConfigService,
  ) {
    const env = this.configService.getEnv();
    this.monitoringConfig = env.monitoring;
    this.semaphore = new AsyncSemaphore(env.maxConcurrency);
  }

  async onModuleInit(): Promise<void> {
    await this.reloadConfiguration({ runStartupChecks: false, notifyStartup: false });
    await this.runStartupChecks();
    await this.telegramService.notifyStartupSummary(this.state.getOverview());
  }

  onModuleDestroy(): void {
    this.clearScheduler();
  }

  listDevices(): MonitorSnapshot[] {
    return this.state.list().filter((item) => item.kind === 'device');
  }

  listSwitches(): MonitorSnapshot[] {
    return this.state.list().filter((item) => item.kind === 'switch');
  }

  listAccessPoints(): MonitorSnapshot[] {
    return this.state.list().filter((item) => item.kind === 'access_point');
  }

  listCameras(): MonitorSnapshot[] {
    return this.state.list().filter((item) => item.kind === 'camera');
  }

  listSmartHome(): MonitorSnapshot[] {
    return this.state.list().filter((item) => item.kind === 'smart_home');
  }

  listServices(): MonitorSnapshot[] {
    return this.state.list().filter((item) => item.kind === 'service');
  }

  getDevice(id: string): MonitorSnapshot {
    const target = this.state.getById(id);
    if (!target || target.kind !== 'device') {
      throw new NotFoundException(`Device ${id} not found`);
    }
    return target;
  }

  getSwitch(id: string): MonitorSnapshot {
    const target = this.state.getById(id);
    if (!target || target.kind !== 'switch') {
      throw new NotFoundException(`Switch ${id} not found`);
    }
    return target;
  }

  getAccessPoint(id: string): MonitorSnapshot {
    const target = this.state.getById(id);
    if (!target || target.kind !== 'access_point') {
      throw new NotFoundException(`Access point ${id} not found`);
    }
    return target;
  }

  getCamera(id: string): MonitorSnapshot {
    const target = this.state.getById(id);
    if (!target || target.kind !== 'camera') {
      throw new NotFoundException(`Camera ${id} not found`);
    }
    return target;
  }

  getSmartHome(id: string): MonitorSnapshot {
    const target = this.state.getById(id);
    if (!target || target.kind !== 'smart_home') {
      throw new NotFoundException(`SmartHome target ${id} not found`);
    }
    return target;
  }

  getService(id: string): MonitorSnapshot {
    const target = this.state.getById(id);
    if (!target || target.kind !== 'service') {
      throw new NotFoundException(`Service ${id} not found`);
    }
    return target;
  }

  getOverview(): OverviewSnapshot {
    return this.state.getOverview();
  }

  getPublicOverview(): PublicOverviewSnapshot {
    return this.state.getPublicOverview();
  }

  async reloadConfiguration(options?: {
    runStartupChecks?: boolean;
    notifyStartup?: boolean;
  }): Promise<void> {
    const nextTargets = this.monitorConfigService.listEnabledTargets();
    this.targets = nextTargets;
    this.state.replaceTargets(nextTargets);
    this.clearScheduler();
    this.startScheduler();

    if (options?.runStartupChecks) {
      await this.runStartupChecks();
    }

    this.realtimeService.publish('snapshot', this.state.getPublicOverview());

    if (options?.notifyStartup) {
      await this.telegramService.notifyStartupSummary(this.state.getOverview());
    }

    this.logger.log(`Reloaded monitoring configuration with ${nextTargets.length} active targets`);
  }

  private async runStartupChecks(): Promise<void> {
    const startupAttempts = Math.max(1, this.monitoringConfig.failureThreshold);

    for (let attempt = 0; attempt < startupAttempts; attempt += 1) {
      const targetsToCheck =
        attempt === 0
          ? this.targets
          : this.targets.filter((target) => {
              const snapshot = this.state.getById(target.id);
              return snapshot?.status === 'unknown';
            });

      if (targetsToCheck.length === 0) {
        return;
      }

      await Promise.all(
        targetsToCheck.map((target) =>
          this.runCheck(target, { notifyTelegramStatusChange: false }),
        ),
      );
    }
  }

  private startScheduler(): void {
    for (const target of this.targets) {
      const timer = setInterval(() => {
        void this.runCheck(target);
      }, target.checkIntervalSec * 1000);

      this.timers.push(timer);
    }
  }

  private clearScheduler(): void {
    for (const timer of this.timers) {
      clearInterval(timer);
    }
    this.timers.length = 0;
  }

  private async runCheck(
    target: MonitorTarget,
    options?: { notifyTelegramStatusChange?: boolean },
  ): Promise<void> {
    if (this.activeChecks.has(target.id)) {
      return;
    }

    this.activeChecks.add(target.id);

    await this.semaphore
      .use(async () => {
        const previous = this.state.getById(target.id);
        const result = await this.executeCheck(target);
        const updated = this.state.applyResult(
          target.id,
          result,
          this.monitoringConfig,
        );

        this.realtimeService.publish('check_completed', {
          overview: this.state.getPublicOverview(),
        });

        if (previous && previous.status !== updated.status) {
          this.realtimeService.publish('status_changed', {
            overview: this.state.getPublicOverview(),
          });
          if (options?.notifyTelegramStatusChange !== false) {
            void this.telegramService.notifyStatusChange(
              updated,
              previous.status,
              updated.status,
            );
          }
        }

        this.logger.debug(
          `${target.kind}:${target.id} status=${updated.status} raw=${result.status} fail=${updated.consecutiveFailures} success=${updated.consecutiveSuccesses} in ${result.durationMs}ms`,
        );
      })
      .finally(() => {
        this.activeChecks.delete(target.id);
      });
  }

  private async executeCheck(target: MonitorTarget) {
    try {
      return await this.getChecker(target).execute(target);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unexpected monitoring error';

      this.logger.warn(`Check failed for ${target.id}: ${message}`);

      return {
        status: 'down' as const,
        checkedAt: new Date().toISOString(),
        durationMs: 0,
        responseTimeMs: null,
        errorMessage: message,
      };
    }
  }

  private getChecker(target: MonitorTarget) {
    if (
      target.kind === 'device' ||
      target.kind === 'switch' ||
      target.kind === 'access_point' ||
      target.kind === 'camera' ||
      (target.kind === 'smart_home' && 'type' in target && target.type === 'ping')
    ) {
      return this.pingChecker;
    }
    if ('protocol' in target && target.protocol === 'http') {
      return this.httpChecker;
    }
    return this.tcpChecker;
  }
}
