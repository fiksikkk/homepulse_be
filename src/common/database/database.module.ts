import { Global, Module } from '@nestjs/common';

import { AppConfigModule } from '../config/app-config.module';
import { DatabaseService } from './database.service';

@Global()
@Module({
  imports: [AppConfigModule],
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class DatabaseModule {}
