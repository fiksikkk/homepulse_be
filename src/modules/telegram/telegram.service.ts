import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import { AppConfigService } from '../../common/config/app-config.service';
import {
  MonitorSnapshot,
  MonitorStatus,
  OverviewSnapshot,
} from '../../common/config/app-config.types';
import { MonitoringState } from '../monitoring/monitoring.state';
import { TelegramFormatterService } from './telegram.formatter';
import {
  TelegramSendMessagePayload,
  TelegramUpdate,
  TelegramUpdateResponse,
} from './telegram.types';

@Injectable()
export class TelegramService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramService.name);
  private readonly telegramConfig;
  private readonly apiBaseUrl;
  private readonly lastNotificationAt = new Map<string, number>();
  private pollingTimer: NodeJS.Timeout | null = null;
  private stopped = false;
  private updateOffset = 0;

  constructor(
    private readonly configService: AppConfigService,
    private readonly monitoringState: MonitoringState,
    private readonly formatter: TelegramFormatterService,
  ) {
    this.telegramConfig = this.configService.getEnv().telegram;
    this.apiBaseUrl = this.telegramConfig.botToken
      ? `https://api.telegram.org/bot${this.telegramConfig.botToken}`
      : null;
  }

  onModuleInit(): void {
    if (!this.telegramConfig.enabled || !this.apiBaseUrl) {
      this.logger.log('Telegram integration is disabled');
      return;
    }

    void this.pollLoop();
  }

  onModuleDestroy(): void {
    this.stopped = true;
    if (this.pollingTimer) {
      clearTimeout(this.pollingTimer);
    }
  }

  async notifyStatusChange(
    target: MonitorSnapshot,
    previousStatus: MonitorStatus,
    currentStatus: MonitorStatus,
  ): Promise<void> {
    if (!this.telegramConfig.enabled) {
      return;
    }

    const recipients =
      this.telegramConfig.notifyChatIds.length > 0
        ? this.telegramConfig.notifyChatIds
        : this.telegramConfig.allowedChatIds;

    if (recipients.length === 0) {
      return;
    }

    if (this.shouldSkipNotification(target.id)) {
      this.logger.debug(`Telegram cooldown active for ${target.id}`);
      return;
    }

    const message = this.formatter.formatStatusChange({
      target,
      previousStatus,
      currentStatus,
    });

    await Promise.all(recipients.map((chatId) => this.sendMessage(chatId, message)));
    this.lastNotificationAt.set(target.id, Date.now());
  }

  async notifyStartupSummary(overview: OverviewSnapshot): Promise<void> {
    if (!this.telegramConfig.enabled) {
      return;
    }

    const recipients =
      this.telegramConfig.notifyChatIds.length > 0
        ? this.telegramConfig.notifyChatIds
        : this.telegramConfig.allowedChatIds;

    if (recipients.length === 0) {
      return;
    }

    const message = this.formatter.formatStartupSummary(overview);

    await Promise.all(recipients.map((chatId) => this.sendMessage(chatId, message)));
  }

  private async pollLoop(): Promise<void> {
    while (!this.stopped) {
      try {
        const updates = await this.getUpdates();
        for (const update of updates) {
          this.updateOffset = update.update_id + 1;
          await this.handleUpdate(update);
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unknown Telegram polling error';
        this.logger.warn(`Telegram polling failed: ${message}`);
        await this.delay(5000);
      }
    }
  }

  private async handleUpdate(update: TelegramUpdate): Promise<void> {
    const message = update.message;
    const text = message?.text?.trim();

    if (!message || !text) {
      return;
    }

    const chatId = String(message.chat.id);

    if (!this.isAllowedChat(chatId)) {
      await this.sendMessage(chatId, 'Access denied for this chat.');
      return;
    }

    if (text === '/start' || text === '/help') {
      await this.sendMessage(
        chatId,
        [
          'HomePulse bot commands:',
          '/status - full current status',
          '/down - only down targets',
          '/whoami - show current chat id',
        ].join('\n'),
      );
      return;
    }

    if (text === '/whoami') {
      await this.sendMessage(chatId, `Current chat id: ${chatId}`);
      return;
    }

    if (text === '/status') {
      const overview = this.monitoringState.getOverview();
      await this.sendMessage(chatId, this.formatter.formatOverview(overview));
      return;
    }

    if (text === '/down') {
      const overview = this.monitoringState.getOverview();
      const items = overview.items.filter((item) => item.status === 'down');
      const filtered = {
        total: items.length,
        up: 0,
        down: items.length,
        unknown: 0,
        items,
      };
      await this.sendMessage(chatId, this.formatter.formatOverview(filtered));
      return;
    }

    await this.sendMessage(
      chatId,
      'Unknown command. Use /status, /down, /whoami or /help.',
    );
  }

  private isAllowedChat(chatId: string): boolean {
    if (this.telegramConfig.allowedChatIds.length === 0) {
      return true;
    }

    return this.telegramConfig.allowedChatIds.includes(chatId);
  }

  private async getUpdates(): Promise<TelegramUpdate[]> {
    const response = await this.callTelegram<TelegramUpdateResponse>('getUpdates', {
      offset: this.updateOffset,
      timeout: this.telegramConfig.pollingTimeoutSec,
      allowed_updates: ['message'],
    });

    return response.result;
  }

  private async sendMessage(chatId: string, text: string): Promise<void> {
    await this.callTelegram('sendMessage', {
      chat_id: chatId,
      text,
    } satisfies TelegramSendMessagePayload);
  }

  private async callTelegram<T>(method: string, body: object): Promise<T> {
    if (!this.apiBaseUrl) {
      throw new Error('Telegram API is not configured');
    }

    const response = await fetch(`${this.apiBaseUrl}/${method}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`Telegram API ${method} failed with HTTP ${response.status}`);
    }

    return (await response.json()) as T;
  }

  private async delay(ms: number): Promise<void> {
    await new Promise<void>((resolve) => {
      this.pollingTimer = setTimeout(resolve, ms);
    });
  }

  private shouldSkipNotification(targetId: string): boolean {
    const lastSentAt = this.lastNotificationAt.get(targetId);
    if (!lastSentAt) {
      return false;
    }

    const cooldownMs = this.telegramConfig.notifyCooldownSec * 1000;
    return Date.now() - lastSentAt < cooldownMs;
  }
}
