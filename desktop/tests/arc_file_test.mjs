// The file Arc's Export Data left, in the real browser: chosen in the import window, its spaces come beside the one there is, folders
// and all, and are there after a restart. Another Markdown file is refused.
import { readFileSync, writeFileSync } from "node:fs";
import { go, out, pages, picture, quit, site, sleep, start, test, titles, until } from "./browser.mjs";

const port = new URL(site).port, hosts = "--host-resolver-rules=MAP *.example.com 127.0.0.1, MAP example.com 127.0.0.1";
const at = (host, path) => `http://${host}:${port}${path}`;
Object.assign(pages, { "/mine": "<title>Mine</title><h1>Mine</h1>", "/tides": "<title>Tide tables</title><h1>Tides</h1>" });
// As Arc writes it, but from Windows, where an editor adds its mark and its line ends.
writeFileSync(`${out}/Arc Data Export.md`, `\uFEFF# Harbour

## Favorites
- ${at("mail.example.com", "/inbox")}
- ${at("tides.example.com", "/tides")}

## Boats
- ${at("boats.example.com", "/")}

### Sails
- ${at("sails.example.com", "/")}

## Empty

# Quay

## Favorites
- ${at("quay.example.com", "/")}
- blob:https://example.com/gone
`.replaceAll("\n", "\r\n"));
writeFileSync(`${out}/README.md`, "# A program\n\nWhat it does.\n\n- https://example.com/download\n");

test("arc_file_test", async () => {
  let ui = await start(hosts);
  await ui.key("t", 84, { ctrl: true });
  await go(ui, at("example.com", "/mine"));
  await until("a tab of one's own", async () => (await titles(ui)).includes("Mine"));
  const box = `document.querySelector("[role=dialog][aria-label=Import]")`;
  const heading = (text) => until(`"${text}"`, () => ui.eval(`(() => { const h = [...${box}.querySelectorAll("h1")]; return h.length === 1 && h[0].textContent === ${JSON.stringify(text)}; })()`));
  const button = (text, within = box) => until(`presses ${text}`, () => ui.eval(`(() => { const b = [...${within}.querySelectorAll("button")].find((e) => (e.getAttribute("aria-label") ?? e.textContent.trim()) === ${JSON.stringify(text)} && !e.disabled); b?.click(); return !!b; })()`));
  /** The file as the system's window gives it to the page: by its name on the disk. */
  const choose = async (name) => {
    const { result } = await ui.send("Runtime.evaluate", { expression: `${box}.querySelector("input[type=file]")` });
    const file = `${out}/${name}`;
    await ui.send("DOM.setFileInputFiles", { files: [process.argv[2].endsWith("yor-in-wine") ? `Z:${file.replaceAll("/", "\\")}` : file], objectId: result.objectId });
  };

  await ui.key(",", 188, { ctrl: true });
  await until("Settings opens", () => ui.eval(`(() => { const tab = document.querySelector("[role=tab]"); tab?.click(); return !!tab; })()`));
  await button("Import from another browser: Import…", "document");
  await heading("Import now to get connected");
  await ui.eval(`${box}.querySelector("[aria-label='Arc Data Export']").scrollIntoView({ block: "center" })`);
  await sleep(500);
  picture("source");
  await button("Arc Data Export");
  await until("it is picked", () => ui.eval(`${box}.querySelector("[aria-label='Arc Data Export']").getAttribute("aria-checked") === "true"`));
  await sleep(300);
  picture("picked");
  await button("Continue");
  await heading("Import Arc's exported file");
  await sleep(400);
  await choose("README.md");
  await until("another file is refused", () => ui.eval(`${box}.querySelector("[role=alert]")?.textContent.includes("This isn't the file Arc exports.")`));
  picture("refused");
  await choose("Arc Data Export.md");
  await until("Arc's is taken", () => ui.eval(`${box}.querySelector("[aria-label=File]").textContent.includes("Arc Data Export.md") && !${box}.querySelector("[role=alert]")`));
  picture("file");
  await button("Continue");
  await heading("Select spaces to import");
  // The pointer shows the space it is over.
  await until("both spaces, with a look inside", () => ui.eval(`(() => { const rows = [...${box}.querySelectorAll("button.row")];
    rows.find((e) => e.textContent.includes("Harbour"))?.dispatchEvent(new PointerEvent("pointerenter"));
    return rows.length === 2 && rows[1].textContent.includes("Quay") && ["Boats", "mail.example.com"].every((e) => ${box}.textContent.includes(e)) && !${box}.textContent.includes("http://"); })()`));
  await sleep(400);
  picture("spaces");
  await button("Continue");
  await until("it all comes over", () => ui.eval(`${box}.textContent.includes("Everything is in place.")`));
  await sleep(300);
  picture("imported");
  const tiles = await ui.eval(`${box}.textContent`);
  if (!tiles.includes("2 spaces") || !tiles.includes("5 of 6 tabs")) throw new Error(tiles);
  await button("Continue");
  await until("it shuts on the first new space", async () => !(await ui.eval(`!!${box}`)) && (await titles(ui)).includes("Boats"));
  const there = async () => { const all = await titles(ui); return ["mail.example.com", "tides.example.com", "Boats"].every((e) => all.includes(e)); };
  await until("a tab goes by its site", there);
  await sleep(600);
  picture("sidebar");
  await ui.eval(`[...document.querySelectorAll("nav .row")].find((e) => e.querySelector(".title")?.textContent === "tides.example.com").querySelector(".open").click()`);
  await until("and by its title once it is opened", async () => (await titles(ui)).includes("Tide tables"));

  await sleep(800);
  await quit();
  ui = await start(hosts);
  await until("the spaces are there the next time", async () => { const all = await titles(ui); return all.includes("Boats") && all.includes("mail.example.com"); });
  await quit();
  const saved = JSON.parse(readFileSync(`${out}/data/sidebar.json`, "utf8")), names = saved.spaces.map((s) => s.title);
  if (names.length !== 3 || !["Harbour", "Quay"].every((e) => names.includes(e)) || !JSON.stringify(saved.items).includes("/mine")) throw new Error(`spaces: ${names}`);
  console.log("ok: beside the space there was, with its tab");
});
