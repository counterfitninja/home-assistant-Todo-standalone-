import { describe, expect, it } from "vitest";
import { formatTaskDateTime, localDateAndTimeToValue, localDateTimeToValue } from "../../src/domain/date-time";

describe("task date and time values", () => {
  it("preserves date-only due values for Home Assistant", () => {
    expect(localDateAndTimeToValue("2026-12-31", "")).toBe("2026-12-31");
  });

  it("converts local date and time inputs to an ISO value", () => {
    expect(localDateAndTimeToValue("2026-12-31", "09:30")).toMatch(/^2026-12-31T/);
    expect(localDateTimeToValue("2026-12-31T09:30")).toMatch(/^2026-12-31T/);
  });

  it("formats stored values for the task row", () => {
    expect(formatTaskDateTime("2026-12-31")).toContain("Dec");
    expect(formatTaskDateTime("2026-12-31T09:30:00.000Z")).toContain("Dec");
  });
});
