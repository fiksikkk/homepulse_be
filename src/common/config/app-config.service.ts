import { Injectable } from '@nestjs/common';
import { existsSync, readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';

import { parse } from 'yaml';

import {
  AccessPointMonitorConfig,
  AppEnvConfig,
  CameraMonitorConfig,
  DeviceMonitorConfig,
  MonitorTarget,
  MonitorsConfigFile,
  ServiceMonitorConfig,
  SmartHomeMonitorConfig,
  SwitchMonitorConfig,
  TelegramConfig,
} from './app-config.types';

@Injectable()
export class AppConfigService {
  private readonly envConfig: AppEnvConfig;
  private readonly monitorTargets: MonitorTarget[];

  constructor() {
    this.envConfig = this.loadEnvConfig();
    this.monitorTargets = this.loadMonitorTargets();
  }

  getEnv(): AppEnvConfig {
    return this.envConfig;
  }

  getMonitorTargets(): MonitorTarget[] {
    return this.monitorTargets;
  }

  private loadEnvConfig(): AppEnvConfig {
    return {
      port: this.parsePositiveInt(process.env.PORT, 3000, 'PORT'),
      logLevel: process.env.LOG_LEVEL?.trim() || 'info',
      configPath: resolve(process.env.CONFIG_PATH ?? 'config/monitors.yaml'),
      defaultTimeoutMs: this.parsePositiveInt(
        process.env.DEFAULT_TIMEOUT_MS,
        3000,
        'DEFAULT_TIMEOUT_MS',
      ),
      maxConcurrency: this.parsePositiveInt(
        process.env.MAX_CONCURRENCY,
        4,
        'MAX_CONCURRENCY',
      ),
      monitoring: {
        failureThreshold: this.parsePositiveInt(
          process.env.MONITOR_FAILURE_THRESHOLD,
          3,
          'MONITOR_FAILURE_THRESHOLD',
        ),
        recoveryThreshold: this.parsePositiveInt(
          process.env.MONITOR_RECOVERY_THRESHOLD,
          2,
          'MONITOR_RECOVERY_THRESHOLD',
        ),
      },
      telegram: this.loadTelegramConfig(),
    };
  }

  private loadTelegramConfig(): TelegramConfig {
    const enabled = this.parseBoolean(process.env.TELEGRAM_ENABLED, false);
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || null;

    if (enabled && !botToken) {
      throw new Error('TELEGRAM_BOT_TOKEN is required when TELEGRAM_ENABLED=true');
    }

    return {
      enabled,
      botToken,
      allowedChatIds: this.parseCsv(process.env.TELEGRAM_ALLOWED_CHAT_IDS),
      notifyChatIds: this.parseCsv(process.env.TELEGRAM_NOTIFY_CHAT_IDS),
      pollingTimeoutSec: this.parsePositiveInt(
        process.env.TELEGRAM_POLLING_TIMEOUT_SEC,
        25,
        'TELEGRAM_POLLING_TIMEOUT_SEC',
      ),
      notifyCooldownSec: this.parsePositiveInt(
        process.env.TELEGRAM_NOTIFY_COOLDOWN_SEC,
        300,
        'TELEGRAM_NOTIFY_COOLDOWN_SEC',
      ),
    };
  }

  private loadMonitorTargets(): MonitorTarget[] {
    const { configPath, defaultTimeoutMs } = this.envConfig;

    if (!existsSync(configPath)) {
      throw new Error(`Config file not found: ${configPath}`);
    }

    const raw = readFileSync(configPath, 'utf-8');
    const extension = extname(configPath).toLowerCase();
    const parsed =
      extension === '.json'
        ? (JSON.parse(raw) as MonitorsConfigFile)
        : (parse(raw) as MonitorsConfigFile);

    return this.validateConfig(parsed, defaultTimeoutMs);
  }

  private validateConfig(
    parsed: MonitorsConfigFile,
    defaultTimeoutMs: number,
  ): MonitorTarget[] {
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Config must be an object');
    }

    const devices = Array.isArray(parsed.devices) ? parsed.devices : [];
    const switches = Array.isArray(parsed.switches) ? parsed.switches : [];
    const accessPoints = Array.isArray(parsed.accessPoints)
      ? parsed.accessPoints
      : [];
    const cameras = Array.isArray(parsed.cameras) ? parsed.cameras : [];
    const smartHome = Array.isArray(parsed.smartHome) ? parsed.smartHome : [];
    const services = Array.isArray(parsed.services) ? parsed.services : [];
    const targets: MonitorTarget[] = [];
    const ids = new Set<string>();

    for (const device of devices) {
      this.assertDevice(device);
      this.assertUniqueId(device.id, ids);
      targets.push({
        ...device,
        kind: 'device',
        timeoutMs: device.timeoutMs ?? defaultTimeoutMs,
      });
    }

    for (const networkSwitch of switches) {
      this.assertSwitch(networkSwitch);
      this.assertUniqueId(networkSwitch.id, ids);
      targets.push({
        ...networkSwitch,
        kind: 'switch',
        timeoutMs: networkSwitch.timeoutMs ?? defaultTimeoutMs,
      });
    }

    for (const accessPoint of accessPoints) {
      this.assertAccessPoint(accessPoint);
      this.assertUniqueId(accessPoint.id, ids);
      targets.push({
        ...accessPoint,
        kind: 'access_point',
        timeoutMs: accessPoint.timeoutMs ?? defaultTimeoutMs,
      });
    }

    for (const camera of cameras) {
      this.assertCamera(camera);
      this.assertUniqueId(camera.id, ids);
      targets.push({
        ...camera,
        kind: 'camera',
        timeoutMs: camera.timeoutMs ?? defaultTimeoutMs,
      });
    }

    for (const smartHomeTarget of smartHome) {
      this.assertSmartHomeTarget(smartHomeTarget);
      this.assertUniqueId(smartHomeTarget.id, ids);
      targets.push({
        ...smartHomeTarget,
        kind: 'smart_home',
        timeoutMs: smartHomeTarget.timeoutMs ?? defaultTimeoutMs,
      });
    }

    for (const service of services) {
      this.assertService(service);
      this.assertUniqueId(service.id, ids);
      targets.push({
        ...service,
        kind: 'service',
        timeoutMs: service.timeoutMs ?? defaultTimeoutMs,
      });
    }

    return targets;
  }

  private assertDevice(device: DeviceMonitorConfig): void {
    if (!device?.id || !device?.name || !device?.host) {
      throw new Error('Each device must include id, name and host');
    }
    if (device.type !== 'ping') {
      throw new Error(`Unsupported device type for ${device.id}: ${device.type}`);
    }
    if (!Number.isInteger(device.checkIntervalSec) || device.checkIntervalSec < 1) {
      throw new Error(`Device ${device.id} must have checkIntervalSec >= 1`);
    }
  }

  private assertService(service: ServiceMonitorConfig): void {
    if (!service?.id || !service?.name || !service?.host) {
      throw new Error('Each service must include id, name and host');
    }
    if (!['http', 'tcp'].includes(service.protocol)) {
      throw new Error(
        `Unsupported service protocol for ${service.id}: ${service.protocol}`,
      );
    }
    if (!Number.isInteger(service.checkIntervalSec) || service.checkIntervalSec < 1) {
      throw new Error(`Service ${service.id} must have checkIntervalSec >= 1`);
    }
    if (service.protocol === 'http' && service.port && service.port < 1) {
      throw new Error(`HTTP service ${service.id} has invalid port`);
    }
    if (service.protocol === 'tcp' && (!service.port || service.port < 1)) {
      throw new Error(`TCP service ${service.id} must define a valid port`);
    }
  }

  private assertSwitch(networkSwitch: SwitchMonitorConfig): void {
    if (!networkSwitch?.id || !networkSwitch?.name || !networkSwitch?.host) {
      throw new Error('Each switch must include id, name and host');
    }
    if (networkSwitch.type !== 'ping') {
      throw new Error(
        `Unsupported switch type for ${networkSwitch.id}: ${networkSwitch.type}`,
      );
    }
    if (
      !Number.isInteger(networkSwitch.checkIntervalSec) ||
      networkSwitch.checkIntervalSec < 1
    ) {
      throw new Error(`Switch ${networkSwitch.id} must have checkIntervalSec >= 1`);
    }
  }

  private assertAccessPoint(accessPoint: AccessPointMonitorConfig): void {
    if (!accessPoint?.id || !accessPoint?.name || !accessPoint?.host) {
      throw new Error('Each access point must include id, name and host');
    }
    if (accessPoint.type !== 'ping') {
      throw new Error(
        `Unsupported access point type for ${accessPoint.id}: ${accessPoint.type}`,
      );
    }
    if (
      !Number.isInteger(accessPoint.checkIntervalSec) ||
      accessPoint.checkIntervalSec < 1
    ) {
      throw new Error(
        `Access point ${accessPoint.id} must have checkIntervalSec >= 1`,
      );
    }
  }

  private assertCamera(camera: CameraMonitorConfig): void {
    if (!camera?.id || !camera?.name || !camera?.host) {
      throw new Error('Each camera must include id, name and host');
    }
    if (camera.type !== 'ping') {
      throw new Error(
        `Unsupported camera type for ${camera.id}: ${camera.type}`,
      );
    }
    if (!Number.isInteger(camera.checkIntervalSec) || camera.checkIntervalSec < 1) {
      throw new Error(`Camera ${camera.id} must have checkIntervalSec >= 1`);
    }
  }

  private assertSmartHomeTarget(smartHomeTarget: SmartHomeMonitorConfig): void {
    if (!smartHomeTarget?.id || !smartHomeTarget?.name || !smartHomeTarget?.host) {
      throw new Error('Each smartHome target must include id, name and host');
    }

    if (
      !Number.isInteger(smartHomeTarget.checkIntervalSec) ||
      smartHomeTarget.checkIntervalSec < 1
    ) {
      throw new Error(
        `SmartHome target ${smartHomeTarget.id} must have checkIntervalSec >= 1`,
      );
    }

    if ('type' in smartHomeTarget) {
      if (smartHomeTarget.type !== 'ping') {
        throw new Error(
          `Unsupported smartHome ping type for ${smartHomeTarget.id}: ${smartHomeTarget.type}`,
        );
      }
      return;
    }

    if (!['http', 'tcp'].includes(smartHomeTarget.protocol)) {
      throw new Error(
        `Unsupported smartHome protocol for ${smartHomeTarget.id}: ${smartHomeTarget.protocol}`,
      );
    }

    if (smartHomeTarget.protocol === 'http' && smartHomeTarget.port && smartHomeTarget.port < 1) {
      throw new Error(`SmartHome HTTP target ${smartHomeTarget.id} has invalid port`);
    }
    if (
      smartHomeTarget.protocol === 'tcp' &&
      (!smartHomeTarget.port || smartHomeTarget.port < 1)
    ) {
      throw new Error(
        `SmartHome TCP target ${smartHomeTarget.id} must define a valid port`,
      );
    }
  }

  private assertUniqueId(id: string, ids: Set<string>): void {
    if (ids.has(id)) {
      throw new Error(`Duplicate monitor id: ${id}`);
    }
    ids.add(id);
  }

  private parsePositiveInt(
    value: string | undefined,
    fallback: number,
    fieldName: string,
  ): number {
    if (value === undefined || value === '') {
      return fallback;
    }
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 1) {
      throw new Error(`${fieldName} must be a positive integer`);
    }
    return parsed;
  }

  private parseBoolean(value: string | undefined, fallback: boolean): boolean {
    if (value === undefined || value === '') {
      return fallback;
    }

    if (value === 'true') {
      return true;
    }
    if (value === 'false') {
      return false;
    }

    throw new Error('Boolean env vars must be "true" or "false"');
  }

  private parseCsv(value: string | undefined): string[] {
    if (!value) {
      return [];
    }

    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
}
