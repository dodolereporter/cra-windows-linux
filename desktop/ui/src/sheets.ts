// How a sheet, a window's panel and the command bar come and go. Cra's are macOS's own (.sheet, .utilityWindow), whose
// times are in no code: these are our reading of them, one for all.
import type { TransitionConfig } from "svelte/transition";
import { bezier, lingers, moves } from "./motion";

const ease = bezier(0, 0, 0.58, 1);
const timed = (ms: number, css: (t: number) => string): TransitionConfig => ({ duration: moves() ? ms : 0, easing: ease, css });
/** What is alone over the page keeps the interface in front of it until it is gone. */
const last = (ms: number) => { if (moves()) lingers.over(ms); };

export const sheetLook = { come: 200, go: 150, drop: 8 };
/** The ground behind a sheet. `alone`: over the page, not in Settings. */
export const dim = (_: Element): TransitionConfig => timed(sheetLook.come, (t) => `opacity: ${t}`);
export const undim = (_: Element, alone?: boolean): TransitionConfig => { if (alone) last(sheetLook.go); return timed(sheetLook.go, (t) => `opacity: ${t}`); };
/** The sheet itself, from a little above; it goes with its ground. */
export const drop = (_: Element): TransitionConfig => timed(sheetLook.come, (t) => `transform: translateY(${(t - 1) * sheetLook.drop}px)`);

export const panelLook = { come: 120, go: 90, from: 0.98 };
/** The command bar [CommandBarPanel, .utilityWindow]. Its field has the keyboard before the first frame: nothing typed waits for it. */
export const appear = (_: Element, kind: "bar" | "address" | "window"): TransitionConfig => kind === "window" ? { duration: 0 } : timed(panelLook.come, (t) => `opacity: ${t}${kind === "bar" ? `; scale: ${panelLook.from + (1 - panelLook.from) * t}` : ""}`);
export const vanish = (_: Element, kind: "bar" | "address" | "window"): TransitionConfig => { if (kind === "window") return { duration: 0 }; last(panelLook.go); return timed(panelLook.go, (t) => `opacity: ${t}`); };
