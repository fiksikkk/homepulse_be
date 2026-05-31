import { Injectable } from '@nestjs/common';

import {
  MonitorCheckResult,
  MonitorTarget,
} from '../../common/config/app-config.types';

@Injectable()
export class HttpChecker {
  async execute(target: MonitorTarget): Promise<MonitorCheckResult> {
    const startedAt = Date.now();
    const timeoutMs = target.timeoutMs ?? 3000;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const url = this.buildUrl(target);
      const response = await fetch(url, {
        method: this.getMethod(target),
        signal: controller.signal,
      });
      const durationMs = Date.now() - startedAt;

      return {
        status: response.ok ? 'up' : 'down',
        checkedAt: new Date().toISOString(),
        durationMs,
        responseTimeMs: durationMs,
        statusCode: response.status,
        errorMessage: response.ok ? undefined : `HTTP ${response.status}`,
      };
    } catch (error) {
      return {
        status: 'down',
        checkedAt: new Date().toISOString(),
        durationMs: Date.now() - startedAt,
        responseTimeMs: null,
        errorMessage: error instanceof Error ? error.message : 'HTTP check failed',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  private buildUrl(target: MonitorTarget): string {
    if (!('protocol' in target) || target.protocol !== 'http') {
      throw new Error('HTTP checker supports only HTTP targets');
    }

    const protocol = 'http';
    const portPart = target.port ? `:${target.port}` : '';
    const path = target.path?.startsWith('/') ? target.path : `/${target.path ?? ''}`;

    return `${protocol}://${target.host}${portPart}${path === '/' ? '' : path}`;
  }

  private getMethod(target: MonitorTarget): 'GET' | 'HEAD' {
    if ('method' in target && target.method) {
      return target.method;
    }

    return 'GET';
  }
}
