// The windows and panels over the page, next to the Mac's.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { panelLook, sheetLook } from "../src/sheets";
import { css } from "./mac";
import { theWindow } from "./window";

/** With motion, an animation that ends when told; each element's own. */
export function moving(run: (all: { on: Element; frames: Keyframe[]; how: KeyframeAnimationOptions; end: () => void }[]) => void) {
  const real = Element.prototype.animate, media = window.matchMedia, all: Parameters<typeof run>[0] = [];
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia;
  Element.prototype.animate = function (frames, how) {
    const a = { onfinish: null as null | (() => void), cancel() {}, currentTime: 0, startTime: 0, effect: null, playState: "running" };
    // Svelte waits with one that lasts nothing.
    if (!(how as KeyframeAnimationOptions).duration) return Object.defineProperty(a, "onfinish", { set: (f?: () => void) => f?.() }) as unknown as Animation;
    all.push({ on: this, frames: frames as Keyframe[], how: how as KeyframeAnimationOptions, end: () => { a.onfinish?.(); flushSync(); } });
    return a as unknown as Animation;
  };
  try { run(all); } finally { Element.prototype.animate = real; window.matchMedia = media; }
}

describe("what comes and goes over the page", () => {
  const w = theWindow();
  const bar = (more: object = {}) => ({ placeholder: "", query: "", push: { version: 1, text: "", selected: false }, previewVersion: 0, selected: 1, rows: ["One", "Two"].map((title) => ({ id: title, kind: "page", title, detail: "", url: "https://none.example/", arrow: false, deletable: false })), places: 2, ...more }) as never;
  it("fades the command bar in with its field already typed in, and out without the keys", () => {
    const tell = w.retell((s) => s);
    moving((all) => {
      tell({ ...w.now, bar: bar() });
      const panel = document.querySelector("[role=dialog][aria-label='Command Bar']")!, field = panel.querySelector("input")!;
      const come = all.find((a) => a.on === panel)!;
      expect(come.how.duration).toBe(panelLook.come);
      // Before the fade is over, and before its first frame.
      expect(document.activeElement).toBe(field);
      field.value = "a";
      field.dispatchEvent(new InputEvent("input", { bubbles: true }));
      expect(w.last("barQuery")).toMatchObject({ title: "a" });
      come.end();
      tell({ ...w.now, bar: undefined });
      expect(panel.isConnected).toBe(true);
      // The interface stays in front for the fade, and takes no click nor key.
      expect(w.last("overlay")).toEqual({ do: "overlay", on: false });
      expect(w.last("notice")).toEqual({ do: "notice", at: [[0, 0, 0, 0]] });
      expect(panel.parentElement!.style.pointerEvents).toBe("none");
      const go = all.findLast((a) => a.on === panel)!;
      expect(go.how.duration).toBe(panelLook.go);
      go.end();
      expect(panel.isConnected).toBe(false);
    });
  });
  it("shows a globe for a page without an icon, and no white tile under it", () => {
    w.retell((s) => ({ ...s, bar: bar() }));
    const tile = () => document.querySelector("#suggestion-1 .tile")!;
    tile().querySelector("img")?.dispatchEvent(new Event("error"));
    flushSync();
    expect(tile().querySelector("img")).toBeNull();
    expect(tile().querySelector("svg")).not.toBeNull();
    expect(css("CommandBar.svelte", ".selected .tile:not(.command):has(> :global(:is(img, i))), .selected .go, .selected .framed:not(.command)")).toContain("#fff");
  });
  it("brings a sheet down with its ground, and takes both away", () => {
    const tell = w.retell((s) => s);
    moving((all) => {
      tell({ ...w.now, shareCra: { message: "m", link: "https://yorbrowser.com/x" } });
      const sheet = document.querySelector(".sheet")!, veil = sheet.parentElement!;
      expect([sheet, veil].map((e) => all.find((a) => a.on === e)?.how.duration)).toEqual([sheetLook.come, sheetLook.come]);
      all.splice(0).forEach((a) => a.end());
      tell({ ...w.now, shareCra: undefined });
      expect(veil.isConnected).toBe(true);
      expect(w.last("notice")).toEqual({ do: "notice", at: [[0, 0, 0, 0]] });
      all.splice(0).forEach((a) => a.end());
      expect(veil.isConnected).toBe(false);
    });
  });
});
