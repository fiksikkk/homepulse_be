import { MonitorSnapshot, MonitorStatus, OverviewSnapshot } from '../../common/config/app-config.types';

export interface TelegramUpdateResponse {
  ok: boolean;
  result: TelegramUpdate[];
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
}

export interface TelegramMessage {
  message_id: number;
  text?: string;
  chat: {
    id: number;
  };
}

export interface TelegramSendMessagePayload {
  chat_id: string;
  text: string;
}

export interface TelegramStatusChangePayload {
  target: MonitorSnapshot;
  previousStatus: MonitorStatus;
  currentStatus: MonitorStatus;
}

export interface TelegramStatusFormatter {
  formatOverview(overview: OverviewSnapshot): string;
  formatStatusChange(payload: TelegramStatusChangePayload): string;
  formatStartupSummary(overview: OverviewSnapshot): string;
}
