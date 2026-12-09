import { describe, expect, it } from "vitest";
import { swipeTab } from "@/lib/client/swipe";

describe("swipeTab", () => {
  it("moves to the next tab on a left swipe and back on a right swipe", () => {
    expect(swipeTab("today", -80, 10)).toBe("week");
    expect(swipeTab("week", -80, 10)).toBe("month");
    expect(swipeTab("month", 80, 10)).toBe("week");
    expect(swipeTab("week", 80, 10)).toBe("today");
  });

  it("stays at the ends of the strip", () => {
    expect(swipeTab("today", 80, 0)).toBe("today");
    expect(swipeTab("month", -80, 0)).toBe("month");
  });

  it("ignores short, vertical and diagonal gestures", () => {
    expect(swipeTab("today", -40, 0)).toBe("today");
    expect(swipeTab("today", -20, -120)).toBe("today");
    expect(swipeTab("today", -70, 60)).toBe("today");
  });
});
