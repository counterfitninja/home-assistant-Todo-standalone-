import { createId, type Reminder, type Task } from "./entities";

export function reminderOccurrenceKey(taskUid: string, scheduledAt: string): string {
  return `${taskUid}:${scheduledAt}`;
}

export function createReminder(
  task: Task,
  permissionState: NotificationPermission | "unsupported"
): Reminder | null {
  if (task.status === "completed") return null;
  const scheduledAt = task.reminderAt ?? normalizeDueForReminder(task.due);
  if (!scheduledAt) return null;
  return {
    reminderId: createId("reminder"),
    taskUid: task.uid,
    occurrenceKey: reminderOccurrenceKey(task.uid, scheduledAt),
    scheduledAt,
    deliveryMode: permissionState === "granted" ? "service_worker" : "in_app",
    permissionState,
    deliveryState: "scheduled"
  };
}

function normalizeDueForReminder(due: string | null): string | null {
  if (!due) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(due)) {
    return new Date(`${due}T23:59:59`).toISOString();
  }
  return due;
}

export function isReminderDue(reminder: Reminder, now = new Date().toISOString()): boolean {
  return reminder.deliveryState === "scheduled" && reminder.scheduledAt <= now;
}
