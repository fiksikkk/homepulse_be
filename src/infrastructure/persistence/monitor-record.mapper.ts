import { AppConfigService } from '../../common/config/app-config.service';
import {
  CreateMonitorInput,
  MonitorRecord,
  UpdateMonitorInput,
} from '../../common/config/app-config.types';

export interface MonitorRow {
  id: string;
  group_id: MonitorRecord['groupId'];
  name: string;
  kind: MonitorRecord['kind'];
  check_type: MonitorRecord['checkType'];
  host: string;
  port: number | null;
  path: string | null;
  method: MonitorRecord['method'];
  check_interval_sec: number;
  timeout_ms: number | null;
  enabled: number;
}

export function mapMonitorRow(row: MonitorRow): MonitorRecord {
  return {
    id: row.id,
    groupId: row.group_id,
    name: row.name,
    kind: row.kind,
    checkType: row.check_type,
    host: row.host,
    port: row.port,
    path: row.path,
    method: row.method,
    checkIntervalSec: row.check_interval_sec,
    timeoutMs: requireTimeoutMs(row),
    enabled: Boolean(row.enabled),
  };
}

export function buildCreateMonitorRecord(
  configService: AppConfigService,
  input: CreateMonitorInput,
): MonitorRecord {
  return configService.validateMonitorRecord({
    id: input.id.trim(),
    groupId: input.groupId.trim(),
    name: input.name.trim(),
    kind: input.kind,
    checkType: input.checkType,
    host: input.host.trim(),
    port: input.port ?? null,
    path: input.path ?? null,
    method: input.method ?? null,
    checkIntervalSec: input.checkIntervalSec,
    timeoutMs: input.timeoutMs,
    enabled: input.enabled ?? true,
  });
}

export function buildUpdatedMonitorRecord(
  configService: AppConfigService,
  current: MonitorRecord,
  input: UpdateMonitorInput,
): MonitorRecord {
  return configService.validateMonitorRecord({
    id: current.id,
    groupId: input.groupId?.trim() ?? current.groupId,
    name: input.name?.trim() ?? current.name,
    kind: input.kind ?? current.kind,
    checkType: input.checkType ?? current.checkType,
    host: input.host?.trim() ?? current.host,
    port: input.port === undefined ? current.port : input.port,
    path: input.path === undefined ? current.path : input.path,
    method: input.method === undefined ? current.method : input.method,
    checkIntervalSec: input.checkIntervalSec ?? current.checkIntervalSec,
    timeoutMs: input.timeoutMs === undefined ? current.timeoutMs : input.timeoutMs,
    enabled: input.enabled ?? current.enabled,
  });
}

function requireTimeoutMs(row: MonitorRow): number {
  const timeoutMs = row.timeout_ms;

  if (timeoutMs === null || !Number.isInteger(timeoutMs) || timeoutMs < 1) {
    throw new Error(`Monitor ${row.id} must have a valid timeout_ms in database`);
  }

  return timeoutMs;
}
