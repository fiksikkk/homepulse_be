import { Injectable } from '@nestjs/common';

import {
  MonitorCheckResult,
  MonitorSnapshot,
  PublicOverviewSnapshot,
  MonitoringConfig,
  MonitorTarget,
  OverviewSnapshot,
} from '../../common/config/app-config.types';

@Injectable()
export class MonitoringState {
  private readonly snapshots = new Map<string, MonitorSnapshot>();

  initialize(targets: MonitorTarget[]): void {
    this.replaceTargets(targets);
  }

  replaceTargets(targets: MonitorTarget[]): void {
    const nextSnapshots = new Map<string, MonitorSnapshot>();

    for (const target of targets) {
      const current = this.snapshots.get(target.id);
      nextSnapshots.set(target.id, {
        ...target,
        status: current?.status ?? 'unknown',
        lastCheckedAt: current?.lastCheckedAt ?? null,
        lastSuccessAt: current?.lastSuccessAt ?? null,
        responseTimeMs: current?.responseTimeMs ?? null,
        statusCode: current?.statusCode,
        errorMessage: current?.errorMessage ?? null,
        consecutiveFailures: current?.consecutiveFailures ?? 0,
        consecutiveSuccesses: current?.consecutiveSuccesses ?? 0,
      });
    }

    this.snapshots.clear();
    for (const [id, snapshot] of nextSnapshots.entries()) {
      this.snapshots.set(id, snapshot);
    }
  }

  clear(): void {
    this.snapshots.clear();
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

  getPublicOverview(): PublicOverviewSnapshot {
    const overview = this.getOverview();

    return {
      total: overview.total,
      up: overview.up,
      down: overview.down,
      unknown: overview.unknown,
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
