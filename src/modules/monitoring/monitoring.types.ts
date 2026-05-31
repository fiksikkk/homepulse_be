import {
  MonitorCheckResult,
  MonitorSnapshot,
  MonitorStatus,
  MonitorTarget,
} from '../../common/config/app-config.types';

export interface StatusChangedEvent {
  target: MonitorSnapshot;
  previousStatus: MonitorStatus;
  currentStatus: MonitorStatus;
}

export interface CheckCompletedEvent {
  target: MonitorSnapshot;
  result: MonitorCheckResult;
}

export interface MonitoringEvents {
  statusChanged: StatusChangedEvent;
  checkCompleted: CheckCompletedEvent;
}

export interface MonitoringChecker {
  execute(target: MonitorTarget): Promise<MonitorCheckResult>;
}
