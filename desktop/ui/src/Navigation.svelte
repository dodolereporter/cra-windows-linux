<!-- Back, Forward and Reload: at the sidebar's top, and at the window's while the sidebar is hidden and no page's bar has them. -->
<script lang="ts">
  import BarGlyph from "./BarGlyph.svelte";
  import { t } from "./l10n";
  import type { Command } from "./host";
  import { swap } from "./motion";
  import { histories } from "./pages.svelte";
  let { back, forward, loading = false, send, keys, toggle = false }: { /** The commands' keys. */ keys?: Record<string, string>; back?: boolean; forward?: boolean; loading?: boolean; send: (c: Command) => void; /** With the button that shows the sidebar before them. */ toggle?: boolean } = $props();
  const says = (name: string, id: string) => (keys?.[id] ? `${name} (${keys[id]})` : name);
  const perform = (title: string) => send({ do: "perform", title });
  // [RefreshButton.stopDelay] ↻ turns to ✕ half a second into a load.
  let stops = $state(false);
  $effect(() => {
    if (!loading) { stops = false; return; }
    const wait = setTimeout(() => (stops = true), 500);
    return () => clearTimeout(wait);
  });
</script>

<div class={["nav", { top: toggle }]} data-control>
  {#if toggle}<button class="presses" aria-label={t("Show Sidebar")} title={says(t("Show Sidebar"), "toggleSidebar")} onclick={() => perform("toggleSidebar")}><BarGlyph name="sidebar" /></button>{/if}
  <button class="presses back" aria-label={t("Back")} title={says(t("Go Back"), "goBack")} disabled={!back} {@attach histories(false)} onclick={() => perform("goBack")}><BarGlyph name="back" size={15.5} /></button>
  <button class="presses forward" aria-label={t("Forward")} title={says(t("Go Forward"), "goForward")} disabled={!forward} {@attach histories(true)} onclick={() => perform("goForward")}><BarGlyph name="forward" size={15.5} /></button>
  <button class={["presses", { turns: !stops }]} aria-label={stops ? t("Stop") : t("Reload")} title={stops ? t("Stop") : says(t("Refresh"), "reload")} onclick={() => perform(stops ? "stop" : "reload")}>
    {#key stops}<span class="glyph" in:swap out:swap><BarGlyph name={stops ? "close" : "reload"} size={14.75} /></span>{/key}</button>
</div>

<style>
  .nav { display: flex; gap: 2px; }
  button { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 8px; }
  /* [SidebarGlyphButton.refresh] */
  button:not(:active) { color: var(--topInk, var(--secondary)); }
  button:disabled { color: var(--topOff, color-mix(in srgb, var(--secondary) 35%, transparent)); }
  .glyph { position: absolute; display: grid; }
  /* In the strip over the page, which is as high as Windows' buttons at its other end. */
  .top { position: absolute; z-index: 1; left: 6px; top: 2px; }
  .top button { height: 28px; }
</style>
