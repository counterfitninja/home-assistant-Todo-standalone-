import { describe, expect, it } from "vitest";
import { permissionLabel, supportsNotifications } from "../../src/adapters/notifications/notification-permissions";

describe("notification contract", () => {
  it("reports permission states without blocking task access", () => {
    expect(permissionLabel("denied")).toBe("Notifications are disabled");
    expect(permissionLabel("unsupported")).toBe("Notifications are unavailable");
    expect(supportsNotifications()).toBe(false);
  });
});
