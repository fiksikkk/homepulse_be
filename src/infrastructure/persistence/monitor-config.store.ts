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
import { MonitorGroupRepository } from './monitor-group.repository';
import { MonitorRepository } from './monitor.repository';

@Injectable()
export class MonitorConfigStore {
  constructor(
    private readonly monitorGroupRepository: MonitorGroupRepository,
    private readonly monitorRepository: MonitorRepository,
  ) {}

  listGroups(): MonitorGroupRecord[] {
    return this.monitorGroupRepository.list();
  }

  getGroup(id: string): MonitorGroupRecord | undefined {
    return this.monitorGroupRepository.getById(id);
  }

  createGroup(input: CreateMonitorGroupInput): MonitorGroupRecord {
    return this.monitorGroupRepository.create(input);
  }

  updateGroup(
    id: string,
    input: UpdateMonitorGroupInput,
  ): MonitorGroupRecord | undefined {
    return this.monitorGroupRepository.update(id, input);
  }

  deleteGroup(id: string): boolean {
    return this.monitorGroupRepository.delete(id);
  }

  listMonitors(): MonitorRecord[] {
    return this.monitorRepository.list();
  }

  getMonitor(id: string): MonitorRecord | undefined {
    return this.monitorRepository.getById(id);
  }

  createMonitor(input: CreateMonitorInput): MonitorRecord {
    return this.monitorRepository.create(input);
  }

  updateMonitor(id: string, input: UpdateMonitorInput): MonitorRecord | undefined {
    return this.monitorRepository.update(id, input);
  }

  deleteMonitor(id: string): boolean {
    return this.monitorRepository.delete(id);
  }

  listEnabledTargets(): MonitorTarget[] {
    return this.monitorRepository.listEnabledTargets();
  }
}
