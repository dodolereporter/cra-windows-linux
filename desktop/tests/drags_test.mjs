// The sidebar's rows dragged with a real pointer [SidebarListDrop]: the line that slides from place to place, the rows that slide
// home, two tabs rested on each other, the places to pin and to add to the favorites, the next space, a drag taken back.
import { film, go, page, pages, picture, quit, real, sleep, start, test, titles, until } from "./browser.mjs";

const names = ["One", "Two", "Three", "Four", "Five"];
for (const name of names) pages[`/${name}`] = `<title>${name}</title><body style="background:#cde"><h1>${name}</h1>`;

await test("drags_test", async () => {
  const ui = await start("--window-size=1000,700");
  for (const name of names) { await ui.key("t", 84, { ctrl: true }); await go(ui, `/${name}`); await page(`/${name}`); }
  await until("five tabs", async () => { const all = await titles(ui); return names.every((n) => all.includes(n)); });
  await ui.eval(`(() => {
    window.rowOf = (t) => [...document.querySelectorAll("section:not([inert]) nav [data-row]")].find((e) => [...e.querySelectorAll(".title")].some((x) => x.textContent === t));
    window.on = (e, x, y) => { const r = e.getBoundingClientRect(); return Math.round(screenX + r.x + r.width * x) + " " + Math.round(screenY + r.y + r.height * y); };
    window.line = () => { const e = document.querySelector("section:not([inert]) .insertion"); if (!e?.classList.contains("shown")) return null; const r = e.getBoundingClientRect(); return Math.round(r.y + r.height / 2); };
    return 1;
  })()`);
  const at = (title, y = 0.5, x = 0.4) => ui.eval(`on(rowOf("${title}"), ${x}, ${y})`), listed = async () => (await titles(ui)).filter((t) => names.includes(t)).join(" ");
  const line = () => ui.eval("line()"), edge = (title, side) => ui.eval(`Math.round(rowOf("${title}").getBoundingClientRect().${side})`);
  const near = (a, b) => a !== null && Math.abs(a - b) <= 3;
  const glide = async (to, steps = 24, ms = 8, from = here) => { here = to; await real(`glide ${from} ${to} ${steps} ${ms}`); };
  let here = "";
  const lift = async (title, x = 0.4) => { here = await at(title, 0.5, x); await real(`press ${here}`); const [a, b] = here.split(" ").map(Number); await glide(`${a + 4} ${b + 8}`, 4, 16); await until(`${title} is lifted`, () => ui.eval(`!!document.querySelector(".row.dragged, .tile.dragged")`)); };
  const drop = async () => { await real(`release ${here}`); await until("the drag is over", () => ui.eval(`!document.querySelector(".carrying")`)); };
  const box = await ui.eval(`[screenX, screenY, 560, innerHeight]`);
  const first = (await listed()).split(" ");
  await sleep(400);

  await film("line", box, async () => {
    await lift(first[4]);
    await glide(await at(first[1], 0.1), 60);
    await until("a line above the second", async () => near(await line(), await edge(first[1], "top")));
    picture("line");
    await ui.eval(`(() => { window.ys = []; const each = () => { ys.push(line()); window.watching && requestAnimationFrame(each); }; window.watching = true; each(); return 1; })()`);
    await glide(await at(first[2], 0.1), 20);
    await until("and above the third", async () => near(await line(), await edge(first[2], "top")));
    await sleep(300);
    const [a, b] = [await edge(first[1], "top"), await edge(first[2], "top")], between = await ui.eval(`(() => { watching = false; return ys.filter((y) => y > ${a} + 4 && y < ${b} - 4).length; })()`);
    if (!between) throw new Error("the line jumped");
    console.log(`ok: it slides there (${between} frames on the way)`);
    await glide(await at(first[4], 0.3));
    await until("no line on itself", async () => (await line()) === null);
    await glide(await at(first[1], 0.1));
    await until("and the line again", async () => near(await line(), await edge(first[1], "top")));
    await ui.eval(`(() => { window.slid = []; new MutationObserver(() => {}); const each = () => { slid.push(["${first[1]}", "${first[4]}"].map((t) => rowOf(t)?.getBoundingClientRect()).map((r) => r && [Math.round(r.y), Math.round(r.height)])); window.watching && requestAnimationFrame(each); }; window.watching = true; each(); return 1; })()`);
    await drop();
    await until("the tab is there", async () => (await listed()) === [first[0], first[4], ...first.slice(1, 4)].join(" "));
    await sleep(400);
  });
  const slid = await ui.eval(`(() => { watching = false; return slid; })()`), ys = new Set(slid.map((s) => s[0]?.[0])), sizes = new Set(slid.flat().map((s) => s?.[1]));
  if (ys.size < 4 || sizes.size !== 1) throw new Error(`rows: ${[...ys]} high ${[...sizes]}`);
  console.log(`ok: the rows slide to their places (${ys.size} places), never squashed`);

  // A drag taken back.
  const was = await listed();
  await lift(first[0]);
  await glide(await at(first[3], 0.9), 40);
  await until("a line below", async () => (await line()) !== null);
  await real("tap Escape");
  await until("Escape takes the line away", async () => (await line()) === null && await ui.eval(`!document.querySelector(".dim, .carrying")`));
  await real(`release ${here}`);
  if (await listed() !== was) throw new Error("Escape moved it");
  console.log("ok: and nothing moved");

  await film("split", box, async () => {
    await lift(first[0]);
    await glide(await at(first[2], 0.45, 0.75), 40);
    await until("rested on another's middle, a split of the two shows", () => ui.eval(`!!document.querySelector(".combine") && !document.querySelector(".combine").classList.contains("leading")`));
    await sleep(250); picture("split");
    await glide(await at(first[2], 0.45, 0.2), 30);
    await until("its place follows the side", () => ui.eval(`!!document.querySelector(".combine.leading")`));
    await sleep(250); picture("split-leading");
    await drop();
    await until("the split is made", () => ui.eval(`(() => { const r = rowOf("${first[2]}"); return r && r === rowOf("${first[0]}") && [...r.querySelectorAll(".title")].map((e) => e.textContent).join(" ") === "${first[0]} ${first[2]}"; })()`));
  });

  await film("pin", box, async () => {
    await lift(first[4]);
    const [x, y] = here.split(" ").map(Number);
    await glide(`${x + 6} ${y + 14}`, 6);
    const pin = await until("the empty pinned list has a place", () => ui.eval(`(() => { const e = document.querySelector("section:not([inert]) .toPin"); return e && on(e, 0.4, 0.5); })()`));
    await sleep(250);
    await glide(await ui.eval(`on(document.querySelector("section:not([inert]) .toPin"), 0.4, 0.5)`) ?? pin, 30);
    await until("which lights", () => ui.eval(`!!document.querySelector(".toPin.aimed")`));
    await sleep(200); picture("pin");
    await drop();
    await until("the tab is pinned", () => ui.eval(`rowOf("${first[4]}").compareDocumentPosition(document.querySelector("section:not([inert]) nav .line")) === 4`));
    await sleep(300);
  });

  await film("favorite", box, async () => {
    await lift(first[1]);
    const card = await ui.eval(`(() => { const e = document.querySelector("section:not([inert]) .toFavorites, section:not([inert]) .favorites, section:not([inert]) .empty"); return e && on(e, 0.4, 0.5); })()`);
    if (!card) throw new Error("no place among the favorites");
    await glide(card, 50);
    await sleep(400); picture("favorite");
    await drop();
    await until("a first favorite", () => ui.eval(`document.querySelectorAll("section:not([inert]) [data-tile]").length === 1`));
    await sleep(500);
    await lift(first[3]);
    await glide(await ui.eval(`on(document.querySelector("section:not([inert]) .toFavorites"), 0.4, 0.5)`), 50);
    await until("Add to Favorites opens under it", () => ui.eval(`(() => { const e = document.querySelector("section:not([inert]) .toFavorites.aimed"); return e && e.getBoundingClientRect().height > 30; })()`));
    await sleep(200); picture("strip");
    await drop();
    await until("a second favorite", () => ui.eval(`document.querySelectorAll("section:not([inert]) [data-tile]").length === 2`));
  });

  const spaces = await ui.eval(`document.querySelectorAll(".dock [data-space], .dock button").length`);
  await ui.eval(`craEngine.send(JSON.stringify({ do: "perform", title: "newSpace" })); 1`);
  await sleep(1200); await real("tap Escape"); await sleep(400);
  picture("spaces");
  console.log(`dock: ${spaces}`);
  await quit();
});
