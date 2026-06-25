import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { AuthGuard } from '../auth/auth.guard';
import {
  CreateMonitorDto,
  CreateMonitorGroupDto,
  UpdateMonitorDto,
  UpdateMonitorGroupDto,
} from './monitoring.dto';
import { MonitorAdminService } from './monitor-admin.service';

@Controller('private')
@UseGuards(AuthGuard)
export class MonitorAdminController {
  constructor(private readonly monitorAdminService: MonitorAdminService) {}

  @Get('monitor-groups')
  listGroups() {
    return this.monitorAdminService.listGroups();
  }

  @Post('monitor-groups')
  createGroup(@Body() body: CreateMonitorGroupDto) {
    return this.monitorAdminService.createGroup(body);
  }

  @Patch('monitor-groups/:id')
  updateGroup(@Param('id') id: string, @Body() body: UpdateMonitorGroupDto) {
    return this.monitorAdminService.updateGroup(id, body);
  }

  @Delete('monitor-groups/:id')
  deleteGroup(@Param('id') id: string) {
    return this.monitorAdminService.deleteGroup(id);
  }

  @Get('monitors')
  listMonitors() {
    return this.monitorAdminService.listMonitors();
  }

  @Post('monitors')
  createMonitor(@Body() body: CreateMonitorDto) {
    return this.monitorAdminService.createMonitor(body);
  }

  @Patch('monitors/:id')
  updateMonitor(@Param('id') id: string, @Body() body: UpdateMonitorDto) {
    return this.monitorAdminService.updateMonitor(id, body);
  }

  @Delete('monitors/:id')
  deleteMonitor(@Param('id') id: string) {
    return this.monitorAdminService.deleteMonitor(id);
  }
}
