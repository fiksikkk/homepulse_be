import { Injectable, NotFoundException } from '@nestjs/common';

import {
  CreateMonitorGroupInput,
  CreateMonitorInput,
  UpdateMonitorGroupInput,
  UpdateMonitorInput,
} from '../../common/config/app-config.types';
import { MonitorConfigService } from './monitor-config.service';
import { MonitoringService } from './monitoring.service';

@Injectable()
export class MonitorAdminService {
  constructor(
    private readonly monitorConfigService: MonitorConfigService,
    private readonly monitoringService: MonitoringService,
  ) {}

  listGroups() {
    return this.monitorConfigService.listGroups();
  }

  async createGroup(input: CreateMonitorGroupInput) {
    const group = this.monitorConfigService.createGroup(input);
    await this.monitoringService.reloadConfiguration();
    return group;
  }

  async updateGroup(id: string, input: UpdateMonitorGroupInput) {
    const group = this.monitorConfigService.updateGroup(id, input);
    if (!group) {
      throw new NotFoundException(`Group ${id} not found`);
    }
    await this.monitoringService.reloadConfiguration();
    return group;
  }

  async deleteGroup(id: string) {
    const deleted = this.monitorConfigService.deleteGroup(id);
    if (!deleted) {
      throw new NotFoundException(`Group ${id} not found`);
    }
    await this.monitoringService.reloadConfiguration();
    return { deleted: true };
  }

  listMonitors() {
    return this.monitorConfigService.listMonitors();
  }

  async createMonitor(input: CreateMonitorInput) {
    const monitor = this.monitorConfigService.createMonitor(input);
    await this.monitoringService.reloadConfiguration({ runStartupChecks: true });
    return monitor;
  }

  async updateMonitor(id: string, input: UpdateMonitorInput) {
    const monitor = this.monitorConfigService.updateMonitor(id, input);
    if (!monitor) {
      throw new NotFoundException(`Monitor ${id} not found`);
    }
    await this.monitoringService.reloadConfiguration({ runStartupChecks: true });
    return monitor;
  }

  async deleteMonitor(id: string) {
    const deleted = this.monitorConfigService.deleteMonitor(id);
    if (!deleted) {
      throw new NotFoundException(`Monitor ${id} not found`);
    }
    await this.monitoringService.reloadConfiguration();
    return { deleted: true };
  }
}
