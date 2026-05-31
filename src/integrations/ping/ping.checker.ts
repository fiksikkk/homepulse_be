import { Injectable } from '@nestjs/common';
import { spawn } from 'node:child_process';

import {
  MonitorCheckResult,
  MonitorTarget,
} from '../../common/config/app-config.types';

@Injectable()
export class PingChecker {
  async execute(target: MonitorTarget): Promise<MonitorCheckResult> {
    const startedAt = Date.now();
    const timeoutMs = target.timeoutMs ?? 3000;

    return new Promise<MonitorCheckResult>((resolve) => {
      const args = ['-c', '1', '-W', String(Math.max(1, Math.ceil(timeoutMs / 1000))), target.host];
      const child = spawn('ping', args);
      let stderr = '';
      let settled = false;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          child.kill('SIGTERM');
          resolve(this.failResult('Ping timeout', startedAt));
        }
      }, timeoutMs);

      child.stderr.on('data', (chunk: Buffer) => {
        stderr += chunk.toString('utf-8');
      });

      child.on('error', (error: Error) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        resolve(this.failResult(error.message, startedAt));
      });

      child.on('close', (code: number | null) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        if (code === 0) {
          const durationMs = Date.now() - startedAt;
          resolve({
            status: 'up',
            checkedAt: new Date().toISOString(),
            durationMs,
            responseTimeMs: durationMs,
          });
          return;
        }
        resolve(this.failResult(stderr.trim() || `Ping exited with code ${code}`, startedAt));
      });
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
