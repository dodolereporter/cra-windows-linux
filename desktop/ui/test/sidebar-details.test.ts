// Small things of the sidebar that show all day, next to the Mac's.
import { flushSync } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Row, ShellState } from "../src/host";
import { comes } from "../src/motion";
import { core, css, mac, number } from "./mac";
import { inSpace, row, theWindow } from "./window";

const w = theWindow();
const one = (selector: string) => document.querySelector<HTMLElement>(selector);
const moving = () => { window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList; };
afterEach(() => { vi.useRealTimers(); });

describe("the row of arrows", () => {
  it("↻ turns to ✕ half a second into a load, and stops it", () => {
    vi.useFakeTimers();
    const tell = w.retell((s) => ({ ...s, loading: true })), last = () => one("aside .nav")!.lastElementChild as HTMLElement;
    vi.advanceTimersByTime(499);
    flushSync();
    expect(last().getAttribute("aria-label")).toBe("Reload");
    vi.advanceTimersByTime(2);
    flushSync();
    expect(last().getAttribute("aria-label")).toBe("Stop");
    w.fire(last(), "click");
    expect(w.last("perform")).toEqual({ do: "perform", title: "stop" });
    tell({ ...w.now, loading: false });
    expect(last().getAttribute("aria-label")).toBe("Reload");
    w.fire(last(), "click");
    expect(w.last("perform")).toEqual({ do: "perform", title: "reload" });
    expect(number(core("RefreshButton"), "stopDelay")).toBe(0.5);
  });
});

describe("the dock", () => {
  it("rests at the Mac's ink, and takes all of it under the pointer", () => {
    expect(mac("Sidebar/List/SidebarView")).toContain("let opacity = 0.45 + 0.55 * ink");
    expect(css("Dock.svelte", ".space")).toContain("--ink: 0; filter: saturate(calc(0.2 + 0.8 * var(--ink))); opacity: calc(0.45 + 0.55 * var(--ink))");
    expect(css("Dock.svelte", ".space:hover")).toContain("--ink: 1");
    expect(css("Dock.svelte", ".space.current")).toContain("--ink: 1");
  });
  it("the space two fingers bring takes the ink of the one they leave", () => {
    w.retell((s) => s);
    const over = one("aside")!, ink = () => [...document.querySelectorAll<HTMLElement>(".dock .space")].map((e) => e.style.getPropertyValue("--ink"));
    expect(ink()).toEqual(["", ""]);
    w.fingers({ phase: "began", touch: true });
    for (let i = 0; i < 10; i++) over.dispatchEvent(new WheelEvent("wheel", { deltaX: 10, deltaY: 0, bubbles: true, cancelable: true }));
    flushSync();
    const [left, came] = ink().map(Number);
    expect(came).toBeGreaterThan(0.05);
    expect(left! + came!).toBeCloseTo(1);
  });
});

describe("a favorite", () => {
  const mail = (more: Partial<Row>) => (s: ShellState) => inSpace(s, { favorites: [row("mail", "Mail", more)] });
  it("has a dot while something in it is unread, but not open or counting down", () => {
    const tell = w.retell(mail({ unread: true }));
    expect(one(".favorites .unread")).toBeTruthy();
    tell(inSpace(mail({ unread: true })(w.now), { selectedTab: "mail" }));
    expect(one(".favorites .unread")).toBeNull();
    tell(inSpace(mail({ unread: true, countdown: "3m" })(w.now), { selectedTab: undefined }));
    expect(one(".favorites .unread")).toBeNull();
  });
});

describe("the list", () => {
  it("goes to a tab out of view in the rows' time, as little as it takes", () => {
    moving();
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
    try {
      const list = document.createElement("nav"), tab = list.appendChild(document.createElement("div"));
      Object.defineProperties(list, { clientHeight: { value: 100 }, scrollHeight: { value: 400 } });
      list.getBoundingClientRect = () => ({ top: 0, bottom: 100 }) as DOMRect;
      tab.getBoundingClientRect = () => ({ top: 150, bottom: 190 }) as DOMRect;
      const start = performance.now();
      comes(tab);
      frames.shift()!(start + 60);
      expect(list.scrollTop).toBeGreaterThan(0);
      expect(list.scrollTop).toBeLessThan(90);
      frames.shift()!(start + 1000);
      expect(list.scrollTop).toBe(90);
      expect(frames).toHaveLength(0);
      tab.getBoundingClientRect = () => ({ top: 20, bottom: 60 }) as DOMRect;
      expect(comes(tab)).toBeUndefined();
    } finally { vi.unstubAllGlobals(); }
  });
});

describe("what answers the press", () => {
  it("is a tab's row, not a folder's, nor the row whose ✕ is held", () => {
    expect(css("TabRow.svelte", ".row:not(.folder):has(> .open:active, > :global(.split) :is(:global(.open), :global(.named)):active)")).toBe(`scale: ${/row == .favorite \? 0.99 : ([\d.]+)/.exec(core("SidebarRowPress"))![1]};`);
    expect(css("TabRow.svelte", ".row:active")).toBe("");
    expect(css("Sidebar.svelte", ".new:active")).toBe("scale: 0.992;");
  });
  it("and a row's small buttons, the fill giving under the glyph", () => {
    const plain = [...document.querySelectorAll("aside nav .close, aside .more, aside .sound")];
    expect(plain.length).toBeGreaterThan(2);
    expect(plain.filter((b) => !b.classList.contains("presses"))).toEqual([]);
  });
  it("Alt makes a split's ✕ the button that takes the tab out of it", () => {
    const panes = [row("p", "P"), row("q", "Q")];
    w.retell((s) => inSpace(s, { today: [{ ...row("s", "S", { children: panes }), folder: false, split: {} } as Row], selectedTab: "p" }));
    expect(one("[data-mark=separate]")).toBeNull();
    w.key("Alt", 18, { altKey: true });
    expect(document.querySelectorAll("[data-mark=separate]")).toHaveLength(2);
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "Alt" }));
    flushSync();
    expect(one("[data-mark=separate]")).toBeNull();
  });
});

describe("the Library", () => {
  it("has the caret in its search as it comes in", () => {
    w.tell({ do: "library", title: "open" });
    expect(document.activeElement).toBe(one(".search input"));
  });
  it("the + of its spaces trades its colours", () => {
    expect(css("SpaceCards.svelte", ".plus:hover")).toContain("background: var(--addInk); color: var(--addFill)");
  });
});

describe("looks", () => {
  it("an icon's corners are 22 % of its side", () => {
    expect(mac("Sidebar/List/SidebarRowViews")).toMatch(/0\.22/);
    expect(css("Favicon.svelte", "img")).toBe("border-radius: 22%;");
  });
  it("the address's buttons fade both ways", () => {
    expect(css("Address.svelte", ".link, .sites")).toContain("opacity: 0; transition: opacity 0.15s, display 0.15s allow-discrete");
  });
  it("the page's shadow is one, with a bar or without, with a page or none", () => {
    expect(css("App.svelte", "main")).toContain("box-shadow: 0 0.8px 7.2px rgb(0 0 0 / 0.26)");
    expect(css("Panes.svelte", ".pane.empty")).not.toContain("box-shadow");
  });
});
