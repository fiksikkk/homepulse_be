import { Injectable } from "@nestjs/common";

import {
  MonitorSnapshot,
  OverviewSnapshot,
} from "../../common/config/app-config.types";
import {
  TelegramStatusChangePayload,
  TelegramStatusFormatter,
} from "./telegram.types";

@Injectable()
export class TelegramFormatterService implements TelegramStatusFormatter {
  formatOverview(overview: OverviewSnapshot): string {
    const lines = [
      "HomePulse status",
      `Total: ${overview.total}`,
      `Up: ${overview.up}`,
      `Down: ${overview.down}`,
      `Unknown: ${overview.unknown}`,
      "",
    ];

    const items = overview.items.map((item) => this.formatItem(item));

    return [...lines, ...items].join("\n").trim();
  }

  formatStatusChange(payload: TelegramStatusChangePayload): string {
    const checkedAt = payload.target.lastCheckedAt
      ? this.formatDateTime(payload.target.lastCheckedAt)
      : "неизвестно";

    return [
      payload.target.name,
      `Статус: ${this.statusLabel(payload.currentStatus)}`,
      `Время: ${checkedAt}`,
    ].join("\n");
  }

  formatStartupSummary(overview: OverviewSnapshot): string {
    const downItems = overview.items.filter((item) => item.status === "down");
    const unknownItems = overview.items.filter(
      (item) => item.status === "unknown",
    );

    if (downItems.length === 0 && unknownItems.length === 0) {
      return [
        "Сервер мониторинга запущен",
        `Время: ${this.formatDateTime(new Date().toISOString())}`,
        "Все сервисы работают 🟢",
      ].join("\n");
    }

    if (downItems.length > 0) {
      return [
        "Сервер мониторинга запущен",
        `Время: ${this.formatDateTime(new Date().toISOString())}`,
        "Есть недоступные сервисы:",
        ...downItems.map(
          (item) => `${item.name} — ${this.statusLabel(item.status)}`,
        ),
      ].join("\n");
    }

    return [
      "Сервер мониторинга запущен",
      `Время: ${this.formatDateTime(new Date().toISOString())}`,
      "Некоторые сервисы перепроверяются:",
      ...unknownItems.map(
        (item) => `${item.name} — ${item.consecutiveFailures} ошибок подряд`,
      ),
    ].join("\n");
  }

  private formatItem(item: MonitorSnapshot): string {
    const base = `${this.icon(item.status)} ${item.name} (${item.kind}) - ${item.status}`;
    const details: string[] = [];

    if (item.kind === "service" && item.port) {
      details.push(`${item.host}:${item.port}`);
    } else {
      details.push(item.host);
    }

    if (item.responseTimeMs !== null) {
      details.push(`${item.responseTimeMs} ms`);
    }

    if (item.errorMessage) {
      details.push(`err: ${item.errorMessage}`);
    }

    return `${base} | ${details.join(" | ")}`;
  }

  private icon(status: MonitorSnapshot["status"]): string {
    if (status === "up") {
      return "[OK]";
    }
    if (status === "down") {
      return "[DOWN]";
    }
    return "[?]";
  }

  private statusLabel(status: MonitorSnapshot["status"]): string {
    if (status === "up") {
      return "🟢 Онлайн";
    }
    if (status === "down") {
      return "🔴 Оффлайн";
    }
    return "🟡 Неизв.";
  }

  private formatDateTime(value: string): string {
    const date = new Date(value);
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");

    return `${hours}:${minutes}:${seconds}`;
  }
}
