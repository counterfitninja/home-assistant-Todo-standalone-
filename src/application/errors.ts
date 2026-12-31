export type ErrorCategory =
  | "network"
  | "unauthorized"
  | "not_found"
  | "not_supported"
  | "validation"
  | "timeout"
  | "unknown";

export class TodoError extends Error {
  readonly category: ErrorCategory;

  constructor(category: ErrorCategory, message: string) {
    super(message);
    this.name = "TodoError";
    this.category = category;
  }
}

export function safeError(error: unknown): { category: ErrorCategory; message: string } {
  if (error instanceof TodoError) {
    return { category: error.category, message: error.message };
  }
  return { category: "unknown", message: "The operation could not be completed." };
}
