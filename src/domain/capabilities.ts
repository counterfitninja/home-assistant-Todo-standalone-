import type { TaskCapabilities } from "./entities";

export const defaultCapabilities: TaskCapabilities = {
  add: true,
  update: true,
  delete: true,
  reorder: false,
  due: false,
  description: false
};

export function supports(capabilities: TaskCapabilities, action: keyof TaskCapabilities): boolean {
  return capabilities[action];
}
