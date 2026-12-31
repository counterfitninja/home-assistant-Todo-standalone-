import { describe, expect, it } from "vitest";
import { toUserSyncState } from "../../src/application/sync-state";

describe("sync state contract", () => {
  it("maps every persistence state to a visible label", () => {
    expect(toUserSyncState("synced")).toBe("Synced");
    expect(toUserSyncState("pending")).toBe("Pending");
    expect(toUserSyncState("retrying")).toBe("Retrying");
    expect(toUserSyncState("conflict")).toBe("Conflict");
    expect(toUserSyncState("failed")).toBe("Failed");
    expect(toUserSyncState("unknown")).toBe("Unknown");
  });
});
