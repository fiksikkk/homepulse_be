export interface AppEnvConfig {
  port: number;
  logLevel: string;
  databasePath: string;
  maxConcurrency: number;
  monitoring: MonitoringConfig;
  auth: AuthConfig;
  telegram: TelegramConfig;
}

export interface MonitoringConfig {
  failureThreshold: number;
  recoveryThreshold: number;
}

export interface TelegramConfig {
  enabled: boolean;
  botToken: string | null;
  allowedChatIds: string[];
  notifyChatIds: string[];
  pollingTimeoutSec: number;
  notifyCooldownSec: number;
}

export interface AuthConfig {
  enabled: boolean;
  adminPassword: string | null;
  totpSecret: string | null;
  tokenSecret: string | null;
  sessionTtlSec: number;
}

export type MonitorKind =
  | 'device'
  | 'switch'
  | 'access_point'
  | 'camera'
  | 'smart_home'
  | 'service';

export type MonitorCheckType = 'ping' | 'http' | 'tcp';

export interface MonitorGroupRecord {
  id: string;
  name: string;
  sortOrder: number;
  enabled: boolean;
}

export interface CreateMonitorGroupInput {
  id: string;
  name: string;
  sortOrder?: number;
  enabled?: boolean;
}

export interface UpdateMonitorGroupInput {
  name?: string;
  sortOrder?: number;
  enabled?: boolean;
}

export interface MonitorRecord {
  id: string;
  groupId: string;
  name: string;
  kind: MonitorKind;
  checkType: MonitorCheckType;
  host: string;
  port: number | null;
  path: string | null;
  method: 'GET' | 'HEAD' | null;
  checkIntervalSec: number;
  timeoutMs: number;
  enabled: boolean;
}

export interface CreateMonitorInput {
  id: string;
  groupId: string;
  name: string;
  kind: MonitorKind;
  checkType: MonitorCheckType;
  host: string;
  port?: number | null;
  path?: string | null;
  method?: 'GET' | 'HEAD' | null;
  checkIntervalSec: number;
  timeoutMs: number;
  enabled?: boolean;
}

export interface UpdateMonitorInput {
  groupId?: string;
  name?: string;
  kind?: MonitorKind;
  checkType?: MonitorCheckType;
  host?: string;
  port?: number | null;
  path?: string | null;
  method?: 'GET' | 'HEAD' | null;
  checkIntervalSec?: number;
  timeoutMs?: number;
  enabled?: boolean;
}

export interface DeviceMonitorTarget {
  id: string;
  name: string;
  host: string;
  type: 'ping';
  checkIntervalSec: number;
  timeoutMs: number;
}

export interface SwitchMonitorTarget {
  id: string;
  name: string;
  host: string;
  type: 'ping';
  checkIntervalSec: number;
  timeoutMs: number;
}

export interface AccessPointMonitorTarget {
  id: string;
  name: string;
  host: string;
  type: 'ping';
  checkIntervalSec: number;
  timeoutMs: number;
}

export interface CameraMonitorTarget {
  id: string;
  name: string;
  host: string;
  type: 'ping';
  checkIntervalSec: number;
  timeoutMs: number;
}

export interface SmartHomePingMonitorTarget {
  id: string;
  name: string;
  host: string;
  type: 'ping';
  checkIntervalSec: number;
  timeoutMs: number;
}

export interface SmartHomeServiceMonitorTarget {
  id: string;
  name: string;
  host: string;
  protocol: 'http' | 'tcp';
  port?: number;
  path?: string;
  method?: 'GET' | 'HEAD';
  checkIntervalSec: number;
  timeoutMs: number;
}

export type SmartHomeMonitorTarget =
  | SmartHomePingMonitorTarget
  | SmartHomeServiceMonitorTarget;

export interface ServiceMonitorTarget {
  id: string;
  name: string;
  host: string;
  port?: number;
  protocol: 'http' | 'tcp';
  path?: string;
  method?: 'GET' | 'HEAD';
  timeoutMs: number;
  checkIntervalSec: number;
}

export type MonitorTarget =
  | ({
      kind: 'device';
    } & DeviceMonitorTarget)
  | ({
      kind: 'switch';
    } & SwitchMonitorTarget)
  | ({
      kind: 'access_point';
    } & AccessPointMonitorTarget)
  | ({
      kind: 'camera';
    } & CameraMonitorTarget)
  | ({
      kind: 'smart_home';
    } & SmartHomeMonitorTarget)
  | ({
      kind: 'service';
    } & ServiceMonitorTarget);

export type MonitorStatus = 'up' | 'down' | 'unknown';

export interface MonitorCheckResult {
  status: MonitorStatus;
  checkedAt: string;
  durationMs: number;
  responseTimeMs: number | null;
  statusCode?: number;
  errorMessage?: string;
}

export type MonitorSnapshot = MonitorTarget & {
  status: MonitorStatus;
  lastCheckedAt: string | null;
  lastSuccessAt: string | null;
  responseTimeMs: number | null;
  statusCode?: number;
  errorMessage: string | null;
  consecutiveFailures: number;
  consecutiveSuccesses: number;
};

export interface OverviewSnapshot {
  total: number;
  up: number;
  down: number;
  unknown: number;
  items: MonitorSnapshot[];
}

export interface PublicOverviewSnapshot {
  total: number;
  up: number;
  down: number;
  unknown: number;
}
