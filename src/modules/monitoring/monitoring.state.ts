import { Injectable } from '@nestjs/common';

import {
  MonitorCheckResult,
  MonitorSnapshot,
  MonitoringConfig,
  MonitorTarget,
  OverviewSnapshot,
} from '../../common/config/app-config.types';

@Injectable()
export class MonitoringState {
  private readonly snapshots = new Map<string, MonitorSnapshot>();

  initialize(targets: MonitorTarget[]): void {
    for (const target of targets) {
      this.snapshots.set(target.id, {
        ...target,
        status: 'unknown',
        lastCheckedAt: null,
        lastSuccessAt: null,
        responseTimeMs: null,
        errorMessage: null,
        consecutiveFailures: 0,
        consecutiveSuccesses: 0,
      });
    }
  }

  list(): MonitorSnapshot[] {
    return Array.from(this.snapshots.values()).sort((left, right) =>
      left.name.localeCompare(right.name),
    );
  }

  getById(id: string): MonitorSnapshot | undefined {
    return this.snapshots.get(id);
  }

  getOverview(): OverviewSnapshot {
    const items = this.list();
    return {
      total: items.length,
      up: items.filter((item) => item.status === 'up').length,
      down: items.filter((item) => item.status === 'down').length,
      unknown: items.filter((item) => item.status === 'unknown').length,
      items,
    };
  }

  applyResult(
    targetId: string,
    result: MonitorCheckResult,
    monitoringConfig: MonitoringConfig,
  ): MonitorSnapshot {
    const current = this.snapshots.get(targetId);
    if (!current) {
      throw new Error(`Unknown target: ${targetId}`);
    }

    const consecutiveFailures =
      result.status === 'down' ? current.consecutiveFailures + 1 : 0;
    const consecutiveSuccesses =
      result.status === 'up' ? current.consecutiveSuccesses + 1 : 0;

    const updated: MonitorSnapshot = {
      ...current,
      status: this.resolveStatus(
        current.status,
        result.status,
        consecutiveFailures,
        consecutiveSuccesses,
        monitoringConfig,
      ),
      lastCheckedAt: result.checkedAt,
      lastSuccessAt:
        result.status === 'up' ? result.checkedAt : current.lastSuccessAt,
      responseTimeMs: result.responseTimeMs,
      statusCode: result.statusCode,
      errorMessage: result.errorMessage ?? null,
      consecutiveFailures,
      consecutiveSuccesses,
    };

    this.snapshots.set(targetId, updated);
    return updated;
  }

  private resolveStatus(
    currentStatus: MonitorSnapshot['status'],
    rawStatus: MonitorCheckResult['status'],
    consecutiveFailures: number,
    consecutiveSuccesses: number,
    monitoringConfig: MonitoringConfig,
  ): MonitorSnapshot['status'] {
    if (rawStatus === 'up') {
      if (currentStatus === 'down') {
        return consecutiveSuccesses >= monitoringConfig.recoveryThreshold
          ? 'up'
          : 'down';
      }

      return 'up';
    }

    if (rawStatus === 'down') {
      if (currentStatus === 'up') {
        return consecutiveFailures >= monitoringConfig.failureThreshold
          ? 'down'
          : 'up';
      }

      if (currentStatus === 'unknown') {
        return consecutiveFailures >= monitoringConfig.failureThreshold
          ? 'down'
          : 'unknown';
      }

      return 'down';
    }

    return currentStatus;
  }
}
