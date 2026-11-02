import { describe, expect, it } from "vitest";
import { applyStreak, type ProgressState } from "./store";

const base = { streak: 4, lastActive: "2026-11-01" } as ProgressState;

describe("streak", () => {
  it("continues on the next day", () => expect(applyStreak(base, "2026-11-02").streak).toBe(5));
  it("resets after a missed day", () => expect(applyStreak(base, "2026-11-04").streak).toBe(1));
  it("unchanged on the same day", () => expect(applyStreak(base, "2026-11-01").streak).toBe(4));
});
