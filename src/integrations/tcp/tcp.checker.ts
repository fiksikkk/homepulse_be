import { Injectable } from '@nestjs/common';
import { Socket } from 'node:net';

import {
  MonitorCheckResult,
  MonitorTarget,
} from '../../common/config/app-config.types';

@Injectable()
export class TcpChecker {
  async execute(target: MonitorTarget): Promise<MonitorCheckResult> {
    if (target.kind !== 'service' || !target.port) {
      throw new Error('TCP checker requires a service target with port');
    }

    const startedAt = Date.now();
    const { port, host } = target;

    return new Promise<MonitorCheckResult>((resolve) => {
      const socket = new Socket();
      const timeoutMs = target.timeoutMs ?? 3000;
      let settled = false;

      const finish = (result: MonitorCheckResult): void => {
        if (settled) {
          return;
        }
        settled = true;
        socket.destroy();
        resolve(result);
      };

      socket.setTimeout(timeoutMs);
      socket.once('connect', () => {
        const durationMs = Date.now() - startedAt;
        finish({
          status: 'up',
          checkedAt: new Date().toISOString(),
          durationMs,
          responseTimeMs: durationMs,
        });
      });
      socket.once('timeout', () => {
        finish(this.failResult('TCP timeout', startedAt));
      });
      socket.once('error', (error: Error) => {
        finish(this.failResult(error.message, startedAt));
      });

      socket.connect(port, host);
    });
  }

  private failResult(message: string, startedAt: number): MonitorCheckResult {
    return {
      status: 'down',
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      responseTimeMs: null,
      errorMessage: message,
    };
  }
}
