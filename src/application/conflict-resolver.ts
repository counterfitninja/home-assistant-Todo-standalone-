import type { Task, TaskSnapshot } from "../domain/entities";

const fields: Array<keyof TaskSnapshot> = [
  "summary",
  "description",
  "status",
  "due",
  "sortOrder"
];

export function findConflictingFields(
  base: TaskSnapshot,
  remote: TaskSnapshot,
  desired: TaskSnapshot
): Array<keyof TaskSnapshot> {
  return fields.filter((field) => remote[field] !== base[field] && desired[field] !== base[field] && remote[field] !== desired[field]);
}

export function mergeTask(base: Task, remote: Task, desired: Task): Task {
  const merged = { ...remote };
  for (const field of fields) {
    if (remote[field] === base[field]) {
      merged[field] = desired[field] as never;
    }
  }
  return merged;
}
