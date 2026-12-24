// A drag in the sidebar as Cra's: where it lands, the line, the rows' slides, and the places that open for it.
import { readFileSync } from "node:fs";
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import numbers from "../src/drag.json";
import { band, edge, fastest, landing, scrolls, type Carried, type Under } from "../src/drop";
import { core, css, mac, number } from "./mac";
import { inSpace, row, theWindow } from "./window";

describe("where it lands [DesktopDrag]", () => {
  it("is what CraCore says, over every row", () => {
    const { carried, rows, shares, lands } = JSON.parse(readFileSync("test/drag-samples.json", "utf8")) as { carried: Carried[]; rows: Under[]; shares: number[]; lands: string[][] };
    for (const [i, c] of carried.entries()) for (const [j, r] of rows.entries()) {
      const got = shares.flatMap((share) => [false, true].map((late) => { const { place, holds } = landing(c, r, share, late, 4, late), letter = place?.[0] ?? "-"; return holds ? letter.toUpperCase() : letter; })).join("");
      expect(got, JSON.stringify([c, r])).toBe(lands[i]![j]);
    }
  });
  it("scrolls near a list's ends, faster the nearer [DragAutoscroller]", () => {
    const from = mac("Sidebar/SidebarListDrop");
    expect([band, fastest]).toEqual([number(from, "band"), number(from, "maxSpeed")]);
    expect([100, 124, 148, 400, 676, 700, 701].map((y) => scrolls(y, 100, 700) + 0)).toEqual([-900, -450, 0, 0, 450, 900, 0]);
  });
  it("is at the sidebar's side within 6 points in and 30 out [SidebarEdgeDrag]", () => {
    const box = { left: 0, right: 264, top: 100, bottom: 700 };
    expect([[-30, 300], [6, 300], [7, 300], [257, 300], [258, 300], [294, 300], [295, 300], [2, 99]].map(([x, y]) => edge(x!, y!, box))).toEqual([-1, -1, undefined, undefined, 1, 1, undefined, undefined]);
  });
});

describe("a row dragged", () => {
  const w = theWindow(), rowTop = (i: number) => 100 + 41 * i;
  const data = () => { const all: Record<string, string> = {}; return { types: [] as string[], getData: (t: string) => all[t] ?? "", setData(t: string, v: string) { all[t] = v; this.types = Object.keys(all); }, dropEffect: "none", effectAllowed: "all" }; };
  const section = "section:not([inert]) ", rows = () => [...document.querySelectorAll<HTMLElement>(`${section}[data-row]`)].filter((r) => ![r, r.closest<HTMLElement>("[data-in]")].some((e) => e?.style.position === "absolute")), nav = () => document.querySelector<HTMLElement>(`${section}nav`)!;
  let real: () => DOMRect, moved: { node: Element; frames: Keyframe[]; ms: number }[];
  beforeEach(() => {
    real = Element.prototype.getBoundingClientRect;
    // Rows 40 high, one under the other; the divider and New Tab are where a pointer in the tests isn't.
    Element.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const i = rows().indexOf(this), depth = Number(this.dataset.depth ?? 0) * 16;
      if (i >= 0) return new DOMRect(8 + depth, rowTop(i), 248 - depth, 40);
      if (this === nav()) return new DOMRect(0, 100, 264, 600);
      if (this.matches(".line")) return new DOMRect(8, rowTop(rows().findIndex((r) => r.dataset.list === w.now.spaces[0]!.todayList)), 248, 0);
      if (this.matches(".column")) return new DOMRect(0, 100, 264, 600);
      return new DOMRect();
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get() { return 600; } });
    moved = [];
    window.matchMedia = ((query: string) => ({ matches: !query.includes("reduced-motion"), addEventListener() {}, removeEventListener() {} })) as never;
    Element.prototype.animate = function (this: Element, frames: Keyframe[], over: KeyframeAnimationOptions) { moved.push({ node: this, frames, ms: over.duration as number }); return { cancel() {}, onfinish: null } as never; } as never;
  });
  afterEach(() => { Element.prototype.getBoundingClientRect = real; delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight; });
  const list = (...titles: string[]) => titles.map((t) => row(t, t));
  const show = (today: ReturnType<typeof list>, pinned: ReturnType<typeof list> = []) => w.retell((s) => inSpace(s, { today, pinned, favorites: [] }));
  const lift = (title: string) => { const d = data(); w.fire(w.row(title), "dragstart", {}, { dataTransfer: d }); return d; };
  const over = (title: string, share: number, at: MouseEventInit = {}) => { const r = w.row(title); return w.fire(r, "dragover", { clientX: 60, clientY: r.getBoundingClientRect().y + 40 * share, ...at }, { dataTransfer: data() }); };
  const line = () => { const e = document.querySelector<HTMLElement>(`${section}.insertion`); return e?.classList.contains("shown") ? parseFloat(e.style.translate.split(" ")[1]!) + 4 : undefined; };

  it("shows one line that goes from place to place, none where nothing would change (19, 5)", () => {
    show(list("a", "b", "c", "d"));
    lift("b");
    over("c", 0.1);
    expect(line(), "under itself").toBeUndefined();
    over("d", 0.1);
    const first = document.querySelector(`${section}.insertion`)!;
    expect([line(), first.classList.contains("first")]).toEqual([rowTop(3) - 100, true]);
    over("d", 0.9);
    expect([line(), document.querySelector(`${section}.insertion`) === first, first.classList.contains("first")]).toEqual([rowTop(3) + 40 - 100, true, false]);
    over("a", 0.9);
    expect(line(), "over itself").toBeUndefined();
    expect(css("DropLine.svelte", ".insertion")).toContain("transition: translate 0.2s, left 0.2s, width 0.2s, opacity 0.2s");
  });
  it("is one level in under an open folder's name, and after what a folder holds (25)", () => {
    const folder = { ...row("f", "f", { children: list("in 1", "in 2") }), expanded: true };
    show(list("a"), [folder, ...list("p")]);
    lift("a");
    over("f", 0.9);
    const at = () => document.querySelector<HTMLElement>(`${section}.insertion`)!;
    nav().style.setProperty("--indent", "16px");
    over("p", 0.9); over("f", 0.9);
    expect([line(), at().style.left]).toEqual([40, "24px"]);
    over("in 1", 0.1);
    expect(line()).toBe(rowTop(1) - 100);
    w.fire(nav(), "dragover", { clientX: 60, clientY: rowTop(4) - 1 }, { dataTransfer: data() });
    expect(line(), "the end of Pinned").toBe(rowTop(3) + 40 - 100);
  });
  it("keeps the line while it rests on a row, then makes a split that follows the side (20, 6)", () => {
    vi.useFakeTimers();
    show(list("a", "b", "c"));
    lift("a");
    over("c", 0.6);
    expect(line()).toBe(rowTop(2) + 40 - 100);
    vi.advanceTimersByTime(numbers.hold * 1000 - 1); flushSync();
    expect(document.querySelector(".combine")).toBeNull();
    vi.advanceTimersByTime(1); flushSync();
    const both = document.querySelector<HTMLElement>(".combine")!;
    expect([both.textContent, both.classList.contains("leading"), line()]).toEqual(["c", true, undefined]);
    w.fire(both, "dragover", { clientX: 200, clientY: rowTop(2) + 20 }, { dataTransfer: data() });
    expect([document.querySelector(".combine") === both, both.classList.contains("leading")]).toEqual([true, false]);
    const from = mac("Sidebar/SidebarListDrop").split("class CombineDropPreview")[1]!;
    expect(from).toContain("context.duration = 0.15");
    expect(css("TabRow.svelte", ".half, .landing")).toContain("transition: left 0.15s ease-out, opacity 0.15s ease-out");
    vi.useRealTimers();
  });
  it("offers no split to picks that hold a folder, nor to more than it takes (29)", () => {
    vi.useFakeTimers();
    for (const [ids, most] of [[["f", "a"], undefined], [["a", "b", "c", "d"], undefined], [["a", "b", "c", "d"], 8]] as const) {
      w.retell((s) => ({ ...inSpace(s, { pinned: [], favorites: [], today: [{ ...row("f", "f", { children: list("x") }), expanded: false }, ...list("a", "b", "c", "d", "e")] }), picks: { ids: [...ids], today: [], pinned: [] }, splitMost: most }));
      lift("a");
      over("e", 0.6);
      vi.advanceTimersByTime(300); flushSync();
      expect(!!document.querySelector(".combine"), ids.join()).toBe(most === 8);
      if (!most) expect(line()).toBeDefined();
      w.fire(w.row("a"), "dragend", {}, { dataTransfer: data() });
    }
    vi.useRealTimers();
  });
  it("says what a split does with it, which keeps its look (12)", () => {
    show([...list("a"), { ...row("s", "s", { children: list("one", "two") }), folder: false, split: { vertical: false, named: true, full: false, name: "s" } }]);
    lift("a");
    over("s", 0.5);
    expect(w.row("s").querySelector(".drop")?.textContent).toBe("Add to Split");
    w.fire(w.row("s"), "drop", {}, { dataTransfer: data() });
    expect(w.last("combine")).toEqual({ do: "combine", id: "a", url: "s", on: false });
  });
  it("slides the rows to their places as it is let go, none squashed (2)", () => {
    const tell = show(list("a", "b", "c", "d"));
    moved = [];
    tell(inSpace(w.now, { today: list("b", "c", "a", "d"), pinned: [], favorites: [] }));
    const slid = moved.filter((m) => rows().includes(m.node as HTMLElement)).map((m) => [(m.node as HTMLElement).dataset.row, m.frames[0], m.ms]);
    expect(slid).toEqual([["b", { translate: "0px 41px" }, 220], ["c", { translate: "0px 41px" }, 220], ["a", { translate: "0px -82px" }, 220]]);
    // Into another list as well, with another row in its place.
    moved = [];
    tell(inSpace(w.now, { today: list("b", "a", "d"), pinned: list("c"), favorites: [] }));
    expect(moved.find((m) => (m.node as HTMLElement).dataset.row === "c")?.frames[0]).toEqual({ translate: "0px 41px" });
    expect(rows().filter((r) => r.dataset.row === "c"), "never twice").toHaveLength(1);
  });
  it("fades a new row in where it stands, and one that goes while the others take its place (sidebar 14)", () => {
    const tell = show(list("a", "b", "c"));
    moved = [];
    tell(inSpace(w.now, { today: list("n", "a", "b", "c"), pinned: [], favorites: [] }));
    expect(moved.filter((m) => (m.node as HTMLElement).dataset.row === "n").map((m) => m.frames[0])).toEqual([{ opacity: 0 }]);
    moved = [];
    tell(inSpace(w.now, { today: list("n", "b", "c"), pinned: [], favorites: [] }));
    const gone = document.querySelector<HTMLElement>(`${section}[data-row=a]`)!;
    expect([gone.style.position, gone.style.top, gone.style.height]).toEqual(["absolute", "41px", "40px"]);
    expect(moved.filter((m) => (m.node as HTMLElement).dataset.row === "b")[0]!.ms).toBe(220);
  });
  it("opens a folder with its rows coming from just above, in a folder's own time", () => {
    const f = (expanded: boolean) => ({ ...row("f", "f", { children: list("x", "y") }), expanded }), tell = show([f(false), ...list("a")]);
    moved = [];
    tell(inSpace(w.now, { today: [f(true), ...list("a")], pinned: [], favorites: [] }));
    expect(moved.filter((m) => (m.node as HTMLElement).dataset.row === "x").map((m) => [m.frames[0], m.ms])).toEqual([[{ opacity: 0 }, 200], [{ translate: "0 -6px" }, 200]]);
    moved = [];
    tell(inSpace(w.now, { today: [f(false), ...list("a")], pinned: [], favorites: [] }));
    expect(moved.find((m) => (m.node as HTMLElement).dataset.row === "a")!.ms).toBe(250);
  });
  it("has a place for the first pinned tab, in the lists alone (15)", () => {
    show(list("a", "b"));
    lift("a");
    expect(document.querySelector(".toPin")).toBeNull();
    over("b", 0.9);
    const pin = document.querySelector<HTMLElement>(".toPin")!;
    expect([pin.textContent, pin.classList.contains("aimed")]).toEqual(["Drop to Pin", false]);
    w.fire(pin, "dragover", {}, { dataTransfer: data() });
    expect([pin.classList.contains("aimed"), line()]).toEqual([true, undefined]);
    w.fire(pin, "drop", {}, { dataTransfer: data() });
    expect(w.last("moveItem")).toEqual({ do: "moveItem", id: "a", url: w.now.spaces[0]!.pinnedList, n: 0 });
    expect(document.querySelector(".toPin")).toBeNull();
  });
  it("opens Add to Favorites under the tiles for what isn't one (16)", () => {
    w.retell((s) => inSpace(s, { today: list("a"), pinned: [], favorites: list("fav") }));
    const strip = () => document.querySelector<HTMLElement>(`${section}.toFavorites`)!;
    lift("a");
    expect(strip().textContent).toBe("");
    w.fire(strip(), "dragover", {}, { dataTransfer: data() });
    expect([strip().textContent, strip().classList.contains("aimed")]).toEqual(["Add to Favorites", true]);
    w.fire(strip(), "drop", {}, { dataTransfer: data() });
    expect(w.last("moveItem")).toMatchObject({ id: "a", url: w.now.spaces[0]!.favoritesList, n: 1 });
  });
  it("lets a favorite out where nothing takes it (18)", () => {
    w.retell((s) => inSpace(s, { today: [], pinned: [], favorites: list("fav") }));
    const tile = document.querySelector(`${section}[data-tile]`)!;
    w.fire(tile, "dragstart", {}, { dataTransfer: data() });
    w.fire(tile, "dragend", { screenX: 1500, screenY: 700 }, { dataTransfer: data() });
    expect(w.last("tearOff")).toEqual({ do: "tearOff", id: "fav", x: 1500, y: 700 });
  });
  it("brings the space next to it, and the one after, while it is held at the sidebar's side (10)", () => {
    vi.useFakeTimers();
    const title = w.now.spaces[0]!.today[0]!.title, ids = w.now.spaces.map((s) => s.id);
    lift(title);
    const at = (x: number) => w.fire(document.body, "dragover", { clientX: x, clientY: 300 }, { dataTransfer: data() });
    at(262);
    vi.advanceTimersByTime(499);
    expect(w.last("focusSpace")).toBeUndefined();
    vi.advanceTimersByTime(1); flushSync();
    expect(w.last("focusSpace")).toEqual({ do: "focusSpace", id: ids[1] });
    w.sent = [];
    at(200); at(262); vi.advanceTimersByTime(400); at(200);
    vi.advanceTimersByTime(600);
    expect(w.last("focusSpace"), "it left").toBeUndefined();
    vi.useRealTimers();
  });
  it("opens a tab whose click slipped into a drag of its own row (#7)", () => {
    show(list("a", "b"));
    lift("b");
    over("b", 0.6);
    w.fire(w.face("b"), "drop", {}, { dataTransfer: data() });
    expect([w.last("selectTab"), w.last("moveItem")]).toEqual([{ do: "selectTab", id: "b" }, undefined]);
  });
  it("lights no row under the pointer that carries it (21)", async () => {
    show(list("a", "b"));
    lift("a");
    await new Promise((r) => setTimeout(r));
    flushSync();
    expect(w.row("a").classList.contains("dragged")).toBe(true);
    expect(css("TabRow.svelte", ".row.dragged")).toBe("scale: 1;");
    expect(css("TabRow.svelte", ".dragged:not(.selected):hover > .close, .dragged:hover .region, .dragged:hover .tabs")).toBe("display: none;");
    // Off the lists it is whole again.
    over("b", 0.9);
    expect(w.row("a").classList.contains("dim")).toBe(true);
    w.fire(document.querySelector(".spaces")!, "dragleave", {}, { dataTransfer: data() });
    expect(w.row("a").classList.contains("dim")).toBe(false);
  });
});

describe("a press on a tab [SidebarRowPress]", () => {
  const w = theWindow();
  const press = (title: string, at: MouseEventInit = { detail: 1 }) => { w.sent = []; w.fire(w.face(title), "mousedown", at); return w.sent.filter((c) => c.do !== "sidebarHold"); };
  it("opens it before it is let go, once", () => {
    w.retell((s) => inSpace(s, { today: [row("a", "a"), row("b", "b")] }));
    expect(press("b")).toEqual([{ do: "selectTab", id: "b", title: "press" }]);
    w.sent = [];
    w.fire(w.face("b"), "click", { detail: 1 });
    expect(w.sent).toEqual([]);
    // From the keyboard there is no press.
    w.fire(w.face("b"), "click", { detail: 0 });
    expect(w.sent).toEqual([{ do: "selectTab", id: "b" }]);
  });
  it("waits for the release where a click does something else, or a drag may", () => {
    w.retell((s) => ({ ...inSpace(s, { today: [row("a", "a"), row("b", "b"), row("c", "c")] }), picks: { ids: ["a", "b"], today: [], pinned: [] } }));
    for (const held of [{ ctrlKey: true }, { shiftKey: true }, { altKey: true }]) expect(press("c", { detail: 1, ...held })).toEqual([]);
    expect([press("c", { detail: 2 }), press("c", { detail: 1, button: 2 }), press("a")]).toEqual([[], [], []]);
    expect(press("c")).toHaveLength(1);
  });
  it("leaves the split on screen where it is, for a drag into it", () => {
    const frame = { x: 0, y: 0, width: 1, height: 1 }, pane = (id: string) => ({ id, title: id, frame, focused: id === "a", empty: false, options: [] });
    w.retell((s) => ({ ...inSpace(s, { today: [row("a", "a"), row("b", "b"), row("c", "c")] }), panes: { panes: [pane("a"), pane("b")], pins: [], dividers: [], pill: 1, pillHover: 1, glow: false } }));
    expect([press("c"), press("a").length]).toEqual([[], 1]);
    w.fire(w.face("c"), "mousedown", { detail: 1 });
    w.fire(w.face("c"), "click", { detail: 1 });
    expect(w.last("selectTab")).toEqual({ do: "selectTab", id: "c" });
  });
});

describe("the room a tab opens over the page [ShellView.setDropPreview]", () => {
  const w = theWindow();
  it("grows from a sliver at its middle, along the split, and slides", () => {
    const pane = { id: "a", title: "a", frame: { x: 0, y: 0, width: 100, height: 300 }, focused: true, empty: false, options: [] };
    w.retell((s) => ({ ...s, panes: { panes: [pane], pins: [], dividers: [], pill: 1, pillHover: 1, glow: false, region: { frame: { x: 110, y: 0, width: 100, height: 300 }, label: "Add Right Split", sideways: true } } }));
    const room = document.querySelector<HTMLElement>(".panes > .region")!;
    expect([room.classList.contains("sideways"), room.style.getPropertyValue("--midX"), room.textContent]).toEqual([true, "160px", "Add Right Split"]);
    const from = core("SplitPaneLayout"), [ms, curve] = [number(from, "dropSlotDuration"), from.match(/dropSlotCurve[^=]*= \[([^\]]*)\]/)![1]];
    expect(readFileSync("src/Panes.svelte", "utf8")).toContain(`.panes > .region { transition: left ${ms}s, top ${ms}s, width ${ms}s, height ${ms}s, opacity ${ms}s; transition-timing-function: cubic-bezier(${curve})`);
  });
});
