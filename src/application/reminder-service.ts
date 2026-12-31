import type { NotificationPort } from "./ports";
import { createReminder, isReminderDue } from "../domain/reminders";
import type { Reminder, Task } from "../domain/entities";
import { currentPermission } from "../adapters/notifications/notification-permissions";

export class ReminderService {
  private reminders = new Map<string, Reminder>();

  constructor(private readonly notifications: NotificationPort) {}

  async sync(tasks: Task[]): Promise<void> {
    const permission = currentPermission();
    for (const task of tasks) {
      const reminder = createReminder(task, permission);
      if (!reminder || this.reminders.has(reminder.occurrenceKey)) continue;
      this.reminders.set(reminder.occurrenceKey, reminder);
      if (isReminderDue(reminder)) {
        await this.deliver(reminder, task.summary);
      }
    }
  }

  async enable(): Promise<NotificationPermission | "unsupported"> {
    return this.notifications.requestPermission();
  }

  private async deliver(reminder: Reminder, summary: string): Promise<void> {
    if (reminder.deliveryState !== "scheduled") return;
    await this.notifications.notify("Todo reminder", { body: summary, tag: reminder.occurrenceKey });
    reminder.deliveryState = "delivered";
  }
}
