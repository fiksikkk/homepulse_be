import { Injectable } from '@nestjs/common';

import {
  CreateMonitorGroupInput,
  CreateMonitorInput,
  MonitorGroupRecord,
  MonitorRecord,
  MonitorTarget,
  UpdateMonitorGroupInput,
  UpdateMonitorInput,
} from '../../common/config/app-config.types';
import { MonitorConfigStore } from '../../infrastructure/persistence/monitor-config.store';

@Injectable()
export class MonitorConfigService {
  constructor(private readonly store: MonitorConfigStore) {}

  listGroups(): MonitorGroupRecord[] {
    return this.store.listGroups();
  }

  getGroup(id: string): MonitorGroupRecord | undefined {
    return this.store.getGroup(id);
  }

  createGroup(input: CreateMonitorGroupInput): MonitorGroupRecord {
    return this.store.createGroup(input);
  }

  updateGroup(
    id: string,
    input: UpdateMonitorGroupInput,
  ): MonitorGroupRecord | undefined {
    return this.store.updateGroup(id, input);
  }

  deleteGroup(id: string): boolean {
    return this.store.deleteGroup(id);
  }

  listMonitors(): MonitorRecord[] {
    return this.store.listMonitors();
  }

  getMonitor(id: string): MonitorRecord | undefined {
    return this.store.getMonitor(id);
  }

  createMonitor(input: CreateMonitorInput): MonitorRecord {
    return this.store.createMonitor(input);
  }

  updateMonitor(id: string, input: UpdateMonitorInput): MonitorRecord | undefined {
    return this.store.updateMonitor(id, input);
  }

  deleteMonitor(id: string): boolean {
    return this.store.deleteMonitor(id);
  }

  listEnabledTargets(): MonitorTarget[] {
    return this.store.listEnabledTargets();
  }
}
