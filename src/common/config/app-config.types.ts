export interface AppEnvConfig {
  port: number;
  logLevel: string;
  configPath: string;
  defaultTimeoutMs: number;
  maxConcurrency: number;
  monitoring: MonitoringConfig;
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

export interface DeviceMonitorConfig {
  id: string;
  name: string;
  host: string;
  type: 'ping';
  checkIntervalSec: number;
  timeoutMs?: number;
}

export interface SwitchMonitorConfig {
  id: string;
  name: string;
  host: string;
  type: 'ping';
  checkIntervalSec: number;
  timeoutMs?: number;
}

export interface AccessPointMonitorConfig {
  id: string;
  name: string;
  host: string;
  type: 'ping';
  checkIntervalSec: number;
  timeoutMs?: number;
}

export interface CameraMonitorConfig {
  id: string;
  name: string;
  host: string;
  type: 'ping';
  checkIntervalSec: number;
  timeoutMs?: number;
}

export interface SmartHomePingMonitorConfig {
  id: string;
  name: string;
  host: string;
  type: 'ping';
  checkIntervalSec: number;
  timeoutMs?: number;
}

export interface SmartHomeServiceMonitorConfig {
  id: string;
  name: string;
  host: string;
  protocol: 'http' | 'tcp';
  port?: number;
  path?: string;
  method?: 'GET' | 'HEAD';
  checkIntervalSec: number;
  timeoutMs?: number;
}

export type SmartHomeMonitorConfig =
  | SmartHomePingMonitorConfig
  | SmartHomeServiceMonitorConfig;

export interface ServiceMonitorConfig {
  id: string;
  name: string;
  host: string;
  port?: number;
  protocol: 'http' | 'tcp';
  path?: string;
  method?: 'GET' | 'HEAD';
  timeoutMs?: number;
  checkIntervalSec: number;
}

export interface MonitorsConfigFile {
  devices: DeviceMonitorConfig[];
  switches: SwitchMonitorConfig[];
  accessPoints: AccessPointMonitorConfig[];
  cameras: CameraMonitorConfig[];
  smartHome: SmartHomeMonitorConfig[];
  services: ServiceMonitorConfig[];
}

export type MonitorTarget =
  | ({
      kind: 'device';
    } & DeviceMonitorConfig)
  | ({
      kind: 'switch';
    } & SwitchMonitorConfig)
  | ({
      kind: 'access_point';
    } & AccessPointMonitorConfig)
  | ({
      kind: 'camera';
    } & CameraMonitorConfig)
  | ({
      kind: 'smart_home';
    } & SmartHomeMonitorConfig)
  | ({
      kind: 'service';
    } & ServiceMonitorConfig);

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
