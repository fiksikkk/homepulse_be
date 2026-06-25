import { Injectable } from '@nestjs/common';
import Database from 'better-sqlite3';

import { AppConfigService } from '../../common/config/app-config.service';
import {
  CreateMonitorGroupInput,
  MonitorGroupRecord,
  UpdateMonitorGroupInput,
} from '../../common/config/app-config.types';
import { DatabaseService } from '../../common/database/database.service';

@Injectable()
export class MonitorGroupRepository {
  private readonly database: Database.Database;
  private readonly statements: MonitorGroupStatements;

  constructor(
    private readonly databaseService: DatabaseService,
    private readonly configService: AppConfigService,
  ) {
    this.database = this.databaseService.getConnection();
    this.statements = this.prepareStatements();
  }

  list(): MonitorGroupRecord[] {
    const rows = this.statements.list.all() as MonitorGroupRow[];

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      sortOrder: row.sort_order,
      enabled: Boolean(row.enabled),
    }));
  }

  getById(id: string): MonitorGroupRecord | undefined {
    const row = this.statements.getById.get(id) as MonitorGroupRow | undefined;

    if (!row) {
      return undefined;
    }

    return {
      id: row.id,
      name: row.name,
      sortOrder: row.sort_order,
      enabled: Boolean(row.enabled),
    };
  }

  create(input: CreateMonitorGroupInput): MonitorGroupRecord {
    const group = this.configService.validateGroupRecord({
      id: input.id.trim(),
      name: input.name.trim(),
      sortOrder: input.sortOrder ?? this.list().length,
      enabled: input.enabled ?? true,
    });

    this.statements.create.run(
      group.id,
      group.name,
      group.sortOrder,
      group.enabled ? 1 : 0,
    );

    return group;
  }

  update(
    id: string,
    input: UpdateMonitorGroupInput,
  ): MonitorGroupRecord | undefined {
    const current = this.getById(id);
    if (!current) {
      return undefined;
    }

    const next = this.configService.validateGroupRecord({
      id: current.id,
      name: input.name?.trim() ?? current.name,
      sortOrder: input.sortOrder ?? current.sortOrder,
      enabled: input.enabled ?? current.enabled,
    });

    this.statements.update.run(
      next.name,
      next.sortOrder,
      next.enabled ? 1 : 0,
      id,
    );

    return next;
  }

  delete(id: string): boolean {
    const result = this.statements.delete.run(id);
    return result.changes > 0;
  }

  private prepareStatements(): MonitorGroupStatements {
    return {
      list: this.database.prepare(
        `
          SELECT id, name, sort_order, enabled
          FROM monitor_groups
          ORDER BY sort_order ASC, name ASC
        `,
      ),
      getById: this.database.prepare(
        `
          SELECT id, name, sort_order, enabled
          FROM monitor_groups
          WHERE id = ?
        `,
      ),
      create: this.database.prepare(
        `
          INSERT INTO monitor_groups (id, name, sort_order, enabled, created_at, updated_at)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `,
      ),
      update: this.database.prepare(
        `
          UPDATE monitor_groups
          SET name = ?, sort_order = ?, enabled = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `,
      ),
      delete: this.database.prepare('DELETE FROM monitor_groups WHERE id = ?'),
    };
  }
}

interface MonitorGroupRow {
  id: string;
  name: string;
  sort_order: number;
  enabled: number;
}

interface MonitorGroupStatements {
  list: Database.Statement;
  getById: Database.Statement;
  create: Database.Statement;
  update: Database.Statement;
  delete: Database.Statement;
}
