import { Controller, MessageEvent, Sse } from '@nestjs/common';
import { Observable, concat, map, of } from 'rxjs';

import { MonitoringService } from '../monitoring/monitoring.service';
import { RealtimeEnvelope, RealtimeService } from './realtime.service';

@Controller()
export class RealtimeController {
  constructor(
    private readonly realtimeService: RealtimeService,
    private readonly monitoringService: MonitoringService,
  ) {}

  @Sse('stream')
  stream(): Observable<MessageEvent> {
    const initial = of<MessageEvent>({
      type: 'snapshot',
      data: this.monitoringService.getPublicOverview(),
    });

    const updates = this.realtimeService.events().pipe(
      map((event: RealtimeEnvelope): MessageEvent => ({
        type: event.type,
        data: event.data,
      })),
    );

    return concat(initial, updates);
  }
}
