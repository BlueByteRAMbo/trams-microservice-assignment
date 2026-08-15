import { NotificationAdapter } from './notification.adapter.interface';

/**
 * ConsoleAdapter — development stub.
 * Logs to stdout instead of actually sending emails/SMS.
 *
 * To swap for SendGrid: create SendGridAdapter implements NotificationAdapter,
 * then change `new ConsoleAdapter()` → `new SendGridAdapter()` in index.ts.
 */
export class ConsoleAdapter implements NotificationAdapter {
  async sendWelcome(name: string, email: string): Promise<void> {
    console.log(`[Email] → ${email} | Subject: Welcome! | Body: Welcome, ${name}! Your account has been created.`);
  }

  async sendUpdateConfirmation(name: string, email: string): Promise<void> {
    console.log(`[Email] → ${email} | Subject: Account Updated | Body: Hi ${name}, your account details were updated.`);
  }

  async sendDeletionConfirmation(name: string, email: string): Promise<void> {
    console.log(`[Email] → ${email} | Subject: Account Deleted | Body: Hi ${name}, your account has been deleted.`);
  }
}
