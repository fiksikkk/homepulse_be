import { Controller, Get, Param, UseGuards } from '@nestjs/common';

import { AuthGuard } from '../auth/auth.guard';
import { MonitoringService } from './monitoring.service';

@Controller('private')
@UseGuards(AuthGuard)
export class PrivateMonitoringController {
  constructor(private readonly monitoringService: MonitoringService) {}

  @Get('overview')
  getOverview() {
    return this.monitoringService.getOverview();
  }

  @Get('devices')
  getDevices() {
    return this.monitoringService.listDevices();
  }

  @Get('devices/:id')
  getDevice(@Param('id') id: string) {
    return this.monitoringService.getDevice(id);
  }

  @Get('switches')
  getSwitches() {
    return this.monitoringService.listSwitches();
  }

  @Get('switches/:id')
  getSwitch(@Param('id') id: string) {
    return this.monitoringService.getSwitch(id);
  }

  @Get('access-points')
  getAccessPoints() {
    return this.monitoringService.listAccessPoints();
  }

  @Get('access-points/:id')
  getAccessPoint(@Param('id') id: string) {
    return this.monitoringService.getAccessPoint(id);
  }

  @Get('cameras')
  getCameras() {
    return this.monitoringService.listCameras();
  }

  @Get('cameras/:id')
  getCamera(@Param('id') id: string) {
    return this.monitoringService.getCamera(id);
  }

  @Get('smart-home')
  getSmartHome() {
    return this.monitoringService.listSmartHome();
  }

  @Get('smart-home/:id')
  getSmartHomeItem(@Param('id') id: string) {
    return this.monitoringService.getSmartHome(id);
  }

  @Get('services')
  getServices() {
    return this.monitoringService.listServices();
  }

  @Get('services/:id')
  getService(@Param('id') id: string) {
    return this.monitoringService.getService(id);
  }
}
