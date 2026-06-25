import { Injectable } from '@nestjs/common';
import { resolve } from 'node:path';

import {
  AppEnvConfig,
  AuthConfig,
  MonitorGroupRecord,
  MonitorRecord,
  MonitorTarget,
  TelegramConfig,
} from './app-config.types';

@Injectable()
export class AppConfigService {
  private readonly envConfig: AppEnvConfig;

  constructor() {
    this.envConfig = this.loadEnvConfig();
  }

  getEnv(): AppEnvConfig {
    return this.envConfig;
  }

  toMonitorTarget(record: MonitorRecord): MonitorTarget {
    const base = {
      id: record.id,
      name: record.name,
      host: record.host,
      checkIntervalSec: record.checkIntervalSec,
      timeoutMs: record.timeoutMs,
    };

    switch (record.kind) {
      case 'device':
      case 'switch':
      case 'access_point':
      case 'camera':
        this.assertPingRecord(record);
        return {
          ...base,
          kind: record.kind,
          type: 'ping',
        };
      case 'smart_home':
        if (record.checkType === 'ping') {
          return {
            ...base,
            kind: 'smart_home',
            type: 'ping',
          };
        }
        return {
          ...base,
          kind: 'smart_home',
          protocol: record.checkType,
          port: record.port ?? undefined,
          path: record.path ?? undefined,
          method: record.method ?? undefined,
        };
      case 'service':
        this.assertServiceRecord(record);
        return {
          ...base,
          kind: 'service',
          protocol: record.checkType as 'http' | 'tcp',
          port: record.port ?? undefined,
          path: record.path ?? undefined,
          method: record.method ?? undefined,
        };
    }
  }

  validateMonitorRecord(record: MonitorRecord): MonitorRecord {
    if (!record.id.trim()) {
      throw new Error('Monitor id is required');
    }
    if (!record.groupId.trim()) {
      throw new Error(`Monitor ${record.id} must have groupId`);
    }
    if (!record.name.trim()) {
      throw new Error(`Monitor ${record.id} must have name`);
    }
    if (!record.host.trim()) {
      throw new Error(`Monitor ${record.id} must have host`);
    }
    if (!Number.isInteger(record.checkIntervalSec) || record.checkIntervalSec < 1) {
      throw new Error(`Monitor ${record.id} must have checkIntervalSec >= 1`);
    }
    if (!Number.isInteger(record.timeoutMs) || record.timeoutMs < 1) {
      throw new Error(`Monitor ${record.id} must have timeoutMs >= 1`);
    }

    if (record.kind === 'service') {
      this.assertServiceRecord(record);
    }

    if (
      record.kind === 'device' ||
      record.kind === 'switch' ||
      record.kind === 'access_point' ||
      record.kind === 'camera'
    ) {
      this.assertPingRecord(record);
    }

    if (record.kind === 'smart_home') {
      if (record.checkType === 'ping') {
        this.assertPingRecord(record);
      } else {
        this.assertHttpOrTcpRecord(record);
      }
    }

    return record;
  }

  validateGroupRecord(group: MonitorGroupRecord): MonitorGroupRecord {
    if (!group.id.trim()) {
      throw new Error('Group id is required');
    }
    if (!group.name.trim()) {
      throw new Error(`Group ${group.id} must have name`);
    }
    if (!Number.isInteger(group.sortOrder) || group.sortOrder < 0) {
      throw new Error(`Group ${group.id} must have sortOrder >= 0`);
    }
    return group;
  }

  private loadEnvConfig(): AppEnvConfig {
    return {
      port: this.parsePositiveInt(process.env.PORT, 3000, 'PORT'),
      logLevel: process.env.LOG_LEVEL?.trim() || 'info',
      databasePath: resolve(process.env.DATABASE_PATH ?? 'data/homepulse.db'),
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
      auth: this.loadAuthConfig(),
      telegram: this.loadTelegramConfig(),
    };
  }

  private loadAuthConfig(): AuthConfig {
    const enabled = this.parseBoolean(process.env.AUTH_ENABLED, false);
    const adminPassword = process.env.AUTH_ADMIN_PASSWORD?.trim() || null;
    const totpSecret = process.env.AUTH_TOTP_SECRET?.trim() || null;
    const tokenSecret = process.env.AUTH_TOKEN_SECRET?.trim() || null;

    if (enabled) {
      if (!adminPassword) {
        throw new Error('AUTH_ADMIN_PASSWORD is required when AUTH_ENABLED=true');
      }
      if (!totpSecret) {
        throw new Error('AUTH_TOTP_SECRET is required when AUTH_ENABLED=true');
      }
      if (!tokenSecret) {
        throw new Error('AUTH_TOKEN_SECRET is required when AUTH_ENABLED=true');
      }
    }

    return {
      enabled,
      adminPassword,
      totpSecret,
      tokenSecret,
      sessionTtlSec: this.parsePositiveInt(
        process.env.AUTH_SESSION_TTL_SEC,
        43200,
        'AUTH_SESSION_TTL_SEC',
      ),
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

  private assertPingRecord(record: MonitorRecord): void {
    if (record.checkType !== 'ping') {
      throw new Error(`Monitor ${record.id} must use ping check type`);
    }
    if (record.port !== null || record.path !== null || record.method !== null) {
      throw new Error(
        `Monitor ${record.id} ping checks cannot define port, path, or method`,
      );
    }
  }

  private assertServiceRecord(record: MonitorRecord): void {
    this.assertHttpOrTcpRecord(record);
  }

  private assertHttpOrTcpRecord(record: MonitorRecord): void {
    if (record.checkType !== 'http' && record.checkType !== 'tcp') {
      throw new Error(`Monitor ${record.id} has unsupported check type: ${record.checkType}`);
    }
    if (record.checkType === 'http' && record.port !== null && record.port < 1) {
      throw new Error(`HTTP monitor ${record.id} has invalid port`);
    }
    if (record.checkType === 'tcp' && (record.port === null || record.port < 1)) {
      throw new Error(`TCP monitor ${record.id} must define a valid port`);
    }
    if (record.method !== null && record.method !== 'GET' && record.method !== 'HEAD') {
      throw new Error(`Monitor ${record.id} has unsupported method: ${record.method}`);
    }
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
