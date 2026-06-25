import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

import {
  MonitorCheckType,
  MonitorKind,
  CreateMonitorGroupInput,
  CreateMonitorInput,
  UpdateMonitorGroupInput,
  UpdateMonitorInput,
} from '../../common/config/app-config.types';

const MONITOR_KINDS: MonitorKind[] = [
  'device',
  'switch',
  'access_point',
  'camera',
  'smart_home',
  'service',
];

const MONITOR_CHECK_TYPES: MonitorCheckType[] = ['ping', 'http', 'tcp'];

export class CreateMonitorGroupDto implements CreateMonitorGroupInput {
  @IsString()
  @IsNotEmpty()
  id!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

export class UpdateMonitorGroupDto implements UpdateMonitorGroupInput {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

export class CreateMonitorDto implements CreateMonitorInput {
  @IsString()
  @IsNotEmpty()
  id!: string;

  @IsString()
  @IsNotEmpty()
  groupId!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsIn(MONITOR_KINDS)
  kind!: MonitorKind;

  @IsIn(MONITOR_CHECK_TYPES)
  checkType!: MonitorCheckType;

  @IsString()
  @IsNotEmpty()
  host!: string;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt()
  @Min(1)
  @Max(65535)
  port?: number | null;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsString()
  path?: string | null;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsIn(['GET', 'HEAD'])
  method?: 'GET' | 'HEAD' | null;

  @IsInt()
  @Min(1)
  checkIntervalSec!: number;

  @IsInt()
  @Min(1)
  timeoutMs!: number;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

export class UpdateMonitorDto implements UpdateMonitorInput {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  groupId?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsIn(MONITOR_KINDS)
  kind?: MonitorKind;

  @IsOptional()
  @IsIn(MONITOR_CHECK_TYPES)
  checkType?: MonitorCheckType;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  host?: string;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt()
  @Min(1)
  @Max(65535)
  port?: number | null;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsString()
  path?: string | null;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsIn(['GET', 'HEAD'])
  method?: 'GET' | 'HEAD' | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  checkIntervalSec?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  timeoutMs?: number;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
