import type { TabId } from "@/lib/types";

/** Tab order, shared by the tab strip, keyboard and swipe navigation. */
export const TABS: TabId[] = ["today", "week", "month"];

const SWIPE_MIN = 60;
const HORIZONTAL_BIAS = 1.5;

/** Tab reached by a touch swipe; stays put unless the gesture is clearly horizontal. */
export function swipeTab(current: TabId, dx: number, dy: number): TabId {
  if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * HORIZONTAL_BIAS) return current;
  const next = TABS.indexOf(current) + (dx < 0 ? 1 : -1);
  return TABS[Math.max(0, Math.min(TABS.length - 1, next))];
}
