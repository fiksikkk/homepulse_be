import { Global, Module } from '@nestjs/common';

import { TelegramFormatterService } from './telegram.formatter';
import { TelegramService } from './telegram.service';

@Global()
@Module({
  providers: [TelegramFormatterService, TelegramService],
  exports: [TelegramService],
})
export class TelegramModule {}
