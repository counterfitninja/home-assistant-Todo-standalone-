import { describe, expect, it } from "vitest";
import { createReminder, isReminderDue, reminderOccurrenceKey } from "../../src/domain/reminders";
import { fixtureTask } from "../fixtures/task-fixtures";

describe("reminder domain", () => {
  it("creates stable, deduplicated due occurrences", () => {
    const task = fixtureTask({ due: "2026-12-31T12:00:00.000Z" });
    const reminder = createReminder(task, "granted");
    expect(reminder?.occurrenceKey).toBe(reminderOccurrenceKey(task.uid, task.due ?? ""));
    expect(reminder?.deliveryState).toBe("scheduled");
  });

  it("only delivers reminders at or after their due time", () => {
    const task = fixtureTask({ due: "2026-12-31T12:00:00.000Z" });
    const reminder = createReminder(task, "granted");
    expect(reminder && isReminderDue(reminder, "2026-12-31T11:59:00.000Z")).toBe(false);
    expect(reminder && isReminderDue(reminder, "2026-12-31T12:00:00.000Z")).toBe(true);
  });

  it("uses an explicit reminder time without changing the task due time", () => {
    const task = fixtureTask({
      due: "2026-12-31T18:00:00.000Z",
      reminderAt: "2026-12-31T17:30:00.000Z"
    });
    const reminder = createReminder(task, "granted");
    expect(reminder?.scheduledAt).toBe("2026-12-31T17:30:00.000Z");
    expect(reminder?.occurrenceKey).toBe(reminderOccurrenceKey(task.uid, "2026-12-31T17:30:00.000Z"));
  });
});
