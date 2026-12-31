type LogContext = Record<string, string | number | boolean | null>;

function sanitize(context: LogContext): LogContext {
  return Object.fromEntries(
    Object.entries(context).map(([key, value]) => {
      const lower = key.toLowerCase();
      return lower.includes("token") || lower.includes("secret") || lower.includes("password")
        ? [key, "[redacted]"]
        : [key, value];
    })
  );
}

export const logger = {
  info(message: string, context: LogContext = {}): void {
    console.info(`[todo] ${message}`, sanitize(context));
  },
  warn(message: string, context: LogContext = {}): void {
    console.warn(`[todo] ${message}`, sanitize(context));
  },
  error(message: string, context: LogContext = {}): void {
    console.error(`[todo] ${message}`, sanitize(context));
  }
};
