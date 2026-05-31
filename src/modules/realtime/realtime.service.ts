import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';

type RealtimeEventName = 'snapshot' | 'status_changed' | 'check_completed';

export interface RealtimeEnvelope {
  type: RealtimeEventName;
  data: object;
}

@Injectable()
export class RealtimeService {
  private readonly stream = new Subject<RealtimeEnvelope>();

  events(): Observable<RealtimeEnvelope> {
    return this.stream.asObservable();
  }

  publish(type: RealtimeEventName, data: object): void {
    this.stream.next({ type, data });
  }
}
