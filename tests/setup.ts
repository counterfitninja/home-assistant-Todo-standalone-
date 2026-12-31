import { afterEach } from "vitest";

afterEach(() => {
  if (typeof localStorage?.clear === "function") {
    localStorage.clear();
  }
});
