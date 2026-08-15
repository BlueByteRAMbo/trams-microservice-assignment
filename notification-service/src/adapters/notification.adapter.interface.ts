/**
 * NotificationAdapter
 *
 * Interface for all notification channels.
 * TO SWAP: implement this interface in a new file (e.g. sendgrid.adapter.ts)
 * and replace `new ConsoleAdapter()` in index.ts — nothing else changes.
 */
export interface NotificationAdapter {
  sendWelcome(name: string, email: string): Promise<void>;
  sendUpdateConfirmation(name: string, email: string): Promise<void>;
  sendDeletionConfirmation(name: string, email: string): Promise<void>;
}
