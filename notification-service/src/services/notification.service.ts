import { NotificationAdapter } from '../adapters/notification.adapter.interface';
import { UserEvent, ProcessedNotification, NotificationStatus } from '../models/notification.model';

/**
 * NotificationService
 *
 * Holds all in-memory state for the notification-service:
 *   - processedIds: idempotency guard (prevents double-sending on redelivery)
 *   - processedLog: audit log exposed via the REST status endpoints
 *
 * NOTE: This is in-memory, matching the assignment scope. For production,
 * persist processedIds and processedLog in a DB (idempotency survives restarts).
 */
export class NotificationService {
  private readonly processedIds = new Set<string>();
  private readonly processedLog: ProcessedNotification[] = [];

  constructor(private readonly adapter: NotificationAdapter) {}

  /** Returns true if this eventId was already processed (redelivery guard). */
  isDuplicate(eventId: string): boolean {
    return this.processedIds.has(eventId);
  }

  /** Dispatch the notification, then record the event as processed. */
  async process(event: UserEvent): Promise<void> {
    const { name, email } = event.data;

    switch (event.eventType) {
      case 'user.created':
        await this.adapter.sendWelcome(name, email);
        break;
      case 'user.updated':
        await this.adapter.sendUpdateConfirmation(name, email);
        break;
      case 'user.deleted':
        await this.adapter.sendDeletionConfirmation(name, email);
        break;
    }

    this.record(event, 'success');
  }

  /** Called when a message is routed to the DLQ after max retries. */
  recordDlq(event: UserEvent): void {
    this.record(event, 'dlq');
  }

  private record(event: UserEvent, status: NotificationStatus): void {
    this.processedIds.add(event.eventId);
    this.processedLog.push({
      eventId:        event.eventId,
      eventType:      event.eventType,
      recipientEmail: event.data.email,
      recipientName:  event.data.name,
      processedAt:    new Date(),
      status,
    });
  }

  getProcessed(): ProcessedNotification[] {
    return [...this.processedLog];
  }

  getStatus(): {
    total: number;
    successful: number;
    dlq: number;
    lastProcessedAt: Date | null;
  } {
    const successful = this.processedLog.filter((n) => n.status === 'success').length;
    const dlq        = this.processedLog.filter((n) => n.status === 'dlq').length;
    const last       = this.processedLog.at(-1);
    return { total: this.processedLog.length, successful, dlq, lastProcessedAt: last?.processedAt ?? null };
  }
}
