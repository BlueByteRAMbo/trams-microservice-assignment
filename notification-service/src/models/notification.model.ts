export type UserEventType = 'user.created' | 'user.updated' | 'user.deleted';

export interface UserEvent {
  eventId: string;
  eventType: UserEventType;
  occurredAt: string;
  version: '1.0';
  data: { id: string; name: string; email: string };
}

export type NotificationStatus = 'success' | 'dlq';

export interface ProcessedNotification {
  eventId: string;
  eventType: UserEventType;
  recipientEmail: string;
  recipientName: string;
  processedAt: Date;
  status: NotificationStatus;
}
