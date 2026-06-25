import { Injectable } from '@nestjs/common';
import Database from 'better-sqlite3';

import { AppConfigService } from '../../common/config/app-config.service';
import {
  CreateMonitorInput,
  MonitorRecord,
  MonitorTarget,
  UpdateMonitorInput,
} from '../../common/config/app-config.types';
import { DatabaseService } from '../../common/database/database.service';
import {
  buildCreateMonitorRecord,
  buildUpdatedMonitorRecord,
  mapMonitorRow,
  MonitorRow,
} from './monitor-record.mapper';

@Injectable()
export class MonitorRepository {
  private readonly database: Database.Database;
  private readonly statements: MonitorStatements;

  constructor(
    private readonly databaseService: DatabaseService,
    private readonly configService: AppConfigService,
  ) {
    this.database = this.databaseService.getConnection();
    this.statements = this.prepareStatements();
  }

  list(): MonitorRecord[] {
    const rows = this.statements.list.all() as MonitorRow[];

    return rows.map(mapMonitorRow);
  }

  getById(id: string): MonitorRecord | undefined {
    const row = this.statements.getById.get(id) as MonitorRow | undefined;

    return row ? mapMonitorRow(row) : undefined;
  }

  create(input: CreateMonitorInput): MonitorRecord {
    const monitor = buildCreateMonitorRecord(this.configService, input);

    this.statements.create.run(
      monitor.id,
      monitor.groupId,
      monitor.name,
      monitor.kind,
      monitor.checkType,
      monitor.host,
      monitor.port,
      monitor.path,
      monitor.method,
      monitor.checkIntervalSec,
      monitor.timeoutMs,
      monitor.enabled ? 1 : 0,
    );

    return monitor;
  }

  update(id: string, input: UpdateMonitorInput): MonitorRecord | undefined {
    const current = this.getById(id);
    if (!current) {
      return undefined;
    }

    const next = buildUpdatedMonitorRecord(this.configService, current, input);

    this.statements.update.run(
      next.groupId,
      next.name,
      next.kind,
      next.checkType,
      next.host,
      next.port,
      next.path,
      next.method,
      next.checkIntervalSec,
      next.timeoutMs,
      next.enabled ? 1 : 0,
      id,
    );

    return next;
  }

  delete(id: string): boolean {
    const result = this.statements.delete.run(id);
    return result.changes > 0;
  }

  listEnabledTargets(): MonitorTarget[] {
    const rows = this.statements.listEnabled.all() as MonitorRow[];

    return rows
      .map(mapMonitorRow)
      .map((monitor) => this.configService.toMonitorTarget(monitor));
  }

  private prepareStatements(): MonitorStatements {
    return {
      list: this.database.prepare(
        `
          SELECT
            id,
            group_id,
            name,
            kind,
            check_type,
            host,
            port,
            path,
            method,
            check_interval_sec,
            timeout_ms,
            enabled
          FROM monitors
          ORDER BY group_id ASC, name ASC
        `,
      ),
      listEnabled: this.database.prepare(
        `
          SELECT
            monitors.id,
            monitors.group_id,
            monitors.name,
            monitors.kind,
            monitors.check_type,
            monitors.host,
            monitors.port,
            monitors.path,
            monitors.method,
            monitors.check_interval_sec,
            monitors.timeout_ms,
            monitors.enabled
          FROM monitors
          INNER JOIN monitor_groups
            ON monitor_groups.id = monitors.group_id
          WHERE monitors.enabled = 1
            AND monitor_groups.enabled = 1
          ORDER BY monitors.group_id ASC, monitors.name ASC
        `,
      ),
      getById: this.database.prepare(
        `
          SELECT
            id,
            group_id,
            name,
            kind,
            check_type,
            host,
            port,
            path,
            method,
            check_interval_sec,
            timeout_ms,
            enabled
          FROM monitors
          WHERE id = ?
        `,
      ),
      create: this.database.prepare(
        `
          INSERT INTO monitors (
            id,
            group_id,
            name,
            kind,
            check_type,
            host,
            port,
            path,
            method,
            check_interval_sec,
            timeout_ms,
            enabled,
            created_at,
            updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `,
      ),
      update: this.database.prepare(
        `
          UPDATE monitors
          SET
            group_id = ?,
            name = ?,
            kind = ?,
            check_type = ?,
            host = ?,
            port = ?,
            path = ?,
            method = ?,
            check_interval_sec = ?,
            timeout_ms = ?,
            enabled = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `,
      ),
      delete: this.database.prepare('DELETE FROM monitors WHERE id = ?'),
    };
  }
}

interface MonitorStatements {
  list: Database.Statement;
  listEnabled: Database.Statement;
  getById: Database.Statement;
  create: Database.Statement;
  update: Database.Statement;
  delete: Database.Statement;
}
