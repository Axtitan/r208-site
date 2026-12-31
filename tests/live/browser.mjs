/* Opens a running copy of the site in a real browser and uses it the way a visitor does. No packages: it talks to
   Chrome or Edge directly.   BASE_URL=http://localhost:3000 node tests/live/browser.mjs [desktop|tablet|phone] [part of a test's name]
   Against a live address only the tests that change nothing are run. */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(new URL(BASE).hostname);
const SLOW = Number(process.env.SLOW || 1); // a computer without a graphics card needs more patience
const WEAK = Number(process.env.WEAK || 0); // WEAK=4 SLOW=4: as if this were a computer four times slower, without a graphics card
const MOST = 60000 * (SLOW > 1 ? 5 : 3); // the longest one test may take
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const exe = [process.env.CHROME, "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((f) => f && existsSync(f));
if (!exe) throw new Error("No Chrome or Edge found. Set CHROME to its path.");

const SIZES = { desktop: [1366, 768], tablet: [820, 1180], phone: [390, 844] };
async function browser(size) {
  const phone = size !== "desktop"; // a finger instead of a mouse
  const dir = mkdtempSync(path.join(os.tmpdir(), "r208-test-"));
  const app = spawn(exe, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + dir, "--mute-audio", "--no-first-run", ...(process.env.CI ? ["--no-sandbox", "--enable-unsafe-swiftshader"] : []), ...(WEAK ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : []), "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const port = await new Promise((ok, no) => {
    let s = "";
    app.stderr.on("data", (d) => { s += d; const m = s.match(/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); });
    app.on("exit", () => no(new Error("The browser closed: " + s)));
    setTimeout(() => no(new Error("The browser did not start: " + s)), 20000).unref();
  });
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const waiting = {}, on = {}, b = { errors: [], bytes: 0, seen: [] };
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) { waiting[d.id]?.(d); delete waiting[d.id]; } else on[d.method]?.(d.params);
  };
  b.on = on;
  /* a call the browser never answers says which one it was, instead of holding up the whole run */
  b.send = (method, params = {}, most = 90000) => new Promise((ok, no) => {
    const late = setTimeout(() => { delete waiting[mine]; no(new Error(`${method} got no answer in ${most / 1000} s: ${(params.expression || JSON.stringify(params)).replace(/\s+/g, " ").slice(0, 160)}`)); }, most), mine = ++id;
    waiting[mine] = (d) => { clearTimeout(late); if (d.error) no(new Error(method + ": " + d.error.message)); else ok(d.result); };
    ws.send(JSON.stringify({ id: mine, method, params }));
  });
  on["Runtime.exceptionThrown"] = (p) => b.errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
  on["Log.entryAdded"] = ({ entry: e }) => { if (e.level === "error" && !/fonts\.(googleapis|gstatic)/.test(e.url || "")) b.errors.push(`${e.text} ${e.url || ""}`); };
  on["Network.loadingFinished"] = (p) => (b.bytes += p.encodedDataLength);
  on["Page.frameNavigated"] = ({ frame }) => { if (!frame.parentId) b.seen.push(frame.url); };
  on["Page.navigatedWithinDocument"] = (p) => b.seen.push(p.url);
  for (const m of ["Page", "Runtime", "Log", "Network"]) await b.send(m + ".enable");
  const [width, height] = SIZES[size];
  await b.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: SLOW > 1 ? 0.5 : 1, mobile: phone });
  if (phone) await b.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  if (WEAK) await b.send("Emulation.setCPUThrottlingRate", { rate: WEAK });
  b.run = async (code, most) => {
    const r = await b.send("Runtime.evaluate", { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true }, most);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  b.until = async (code, what, ms = 15000) => {
    for (const end = Date.now() + ms * SLOW; Date.now() < end; await wait(60)) if (await b.run(`try{return !!(${code})}catch(e){return false}`, 12000).catch(() => false)) return;
    throw new Error("Waited too long for " + what);
  };
  /* the page is open once the keyboard has gone and the heading can be used */
  b.ready = (what) => b.until("document.readyState==='complete'&&window.R208&&!R208Loader.busy()&&!document.querySelector('.r208-loader,#r208-loader')", what + " to open", 25000);
  b.open = async (at) => { b.errors.length = 0; await b.send("Page.navigate", { url: BASE + at }); await b.until(`location.pathname===${JSON.stringify(at.replace(/[?#].*/, ""))}`, at); await b.ready(at); };
  b.press = (sel) => b.run(`const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.offsetParent||x.getClientRects().length)||document.querySelector(${JSON.stringify(sel)});if(!e)throw new Error('missing: '+${JSON.stringify(sel)});e.click()`);
  /* two fingers on a laptop, one finger on a phone */
  b.scroll = async (by) => {
    const from = await b.run("return scrollY"), x = width / 2, y = height * 0.62;
    if (phone) {
      await b.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (let i = 1; i <= 10; i++) { await b.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - (by * i) / 10 }] }); await wait(16); }
      await b.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else for (let i = 0; i < 10; i++) { await b.send("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY: by / 10 }); await wait(16); }
    await wait(700);
    return (await b.run("return scrollY")) - from;
  };
  /* one turn of the wheel or two fingers, and one swipe that ends still */
  b.wheel = async (deltaX, deltaY, then = 1300) => { await b.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: width / 2, y: height * 0.5, deltaX, deltaY }); await wait(then); };
  b.swipe = async (dx, dy) => {
    const x = width * (dx < 0 ? 0.8 : dx > 0 ? 0.2 : 0.5), y = height * (dy < 0 ? 0.8 : dy > 0 ? 0.3 : 0.45);
    await b.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let i = 1; i <= 12; i++) { await b.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (dx * i) / 12, y: y + (dy * i) / 12 }] }); await wait(14); }
    await b.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await wait(1300);
  };
  /* a finger or the mouse goes down somewhere, moves and lets go; and a letter on the keyboard */
  b.drag = async (x, y, dx, dy, steps = 14) => {
    const send = (type, px, py) => (phone ? b.send("Input.dispatchTouchEvent", { type: { down: "touchStart", move: "touchMove", up: "touchEnd" }[type], touchPoints: type === "up" ? [] : [{ x: px, y: py }] }) : b.send("Input.dispatchMouseEvent", { type: { down: "mousePressed", move: "mouseMoved", up: "mouseReleased" }[type], x: px, y: py, button: "left", buttons: type === "up" ? 0 : 1, clickCount: 1 }));
    if (!phone) await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("down", x, y);
    for (let i = 1; i <= steps; i++) { await send("move", x + (dx * i) / steps, y + (dy * i) / steps); await wait(16); }
    await send("up", x + dx, y + dy);
    await wait(500);
  };
  b.key = async (key) => { const code = /^[a-z]$/i.test(key) ? "Key" + key.toUpperCase() : /^\d$/.test(key) ? "Digit" + key : key; for (const type of ["keyDown", "keyUp"]) await b.send("Input.dispatchKeyEvent", { type, key, code, ...(key.length === 1 && type === "keyDown" ? { text: key } : {}) }); await wait(250); };
  b.middle = (sel) => b.run(`const e=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:e.left+e.width/2,y:e.top+e.height/2,w:e.width,h:e.height}`);
  b.close = async () => { await Promise.race([b.send("Browser.close").catch(() => {}), wait(1500)]); /* it may close before it answers */ app.kill(); await wait(400); try { rmSync(dir, { recursive: true, force: true }); } catch { /* Windows may still hold it */ } };
  return b;
}

const check = (ok, text) => { if (!ok) throw new Error(text); };
/* the browser freshens its own copy of a page behind the scenes (stale-while-revalidate); that is not the site asking */
const refresh = (type) => type === "Other";
const PAGES = ["/", "/services", "/service-web-design-development", "/projects", "/project-blood-donor-app", "/about", "/journal", "/contact", "/privacy", "/terms", "/status", "/nowhere"];

const tests = {
  async "every page opens cleanly, scrolls and fits the screen"(b) {
    for (const at of PAGES) {
      b.bytes = 0;
      await b.open(at);
      const p = await b.run(`return {wide:document.documentElement.scrollWidth-innerWidth,h1:document.querySelectorAll('h1').length,room:document.documentElement.scrollHeight-innerHeight,
        broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.currentSrc).map(i=>i.currentSrc),
        nameless:[...document.querySelectorAll('a,button')].filter(e=>e.getClientRects().length&&!(e.getAttribute('aria-label')||e.textContent.trim()||e.querySelector('[aria-label]'))).length,
        ids:[...document.querySelectorAll('[id]')].map(e=>e.id).filter((x,i,a)=>a.indexOf(x)!==i)}`);
      check(p.wide <= 0, `${at} is ${p.wide}px wider than the screen`);
      check(p.h1 === 1, `${at} has ${p.h1} main headings`);
      check(!p.broken.length, `${at} has broken pictures: ${p.broken}`);
      check(!p.nameless, `${at} has ${p.nameless} links or buttons without a name`);
      check(!p.ids.length, `${at} uses an id twice: ${p.ids}`);
      if (p.room > 400) { const moved = await b.scroll(300); check(moved > 120, `${at} did not scroll (${moved}px)`); }
      const errors = b.errors.filter((e) => !(at === "/nowhere" && /404/.test(e)));
      check(!errors.length, `${at}: ${errors.join(" | ")}`);
      const limit = at === "/" ? 2200 : 1700;
      check(b.bytes < limit * 1024, `${at} loads ${Math.round(b.bytes / 1024)} KB, more than ${limit}`);
    }
  },

  async "pages reached from the home page still scroll"(b) {
    await b.open("/");
    check((await b.scroll(300)) > 120, "the home page did not scroll");
    for (const at of ["/service-web-design-development", "/projects", "/about", "/", "/contact", "/services"]) {
      b.errors.length = 0;
      await b.press(at === "/" ? ".chip" : `a[href="${at}"]`);
      await b.until(`location.pathname===${JSON.stringify(at)}`, at);
      await b.ready(at);
      await wait(300);
      const moved = await b.scroll(300);
      check(moved > 120, `${at} did not scroll after coming from another page (${moved}px)`);
      check(!b.errors.length, `${at}: ${b.errors.join(" | ")}`);
    }
    await b.run("history.back()");
    await b.until("location.pathname==='/contact'", "the back button");
  },

  async "the recent projects move with every kind of scrolling, and let go at the end"(b, phone) {
    await b.open("/");
    await wait(2500);
    if (await b.run("return !!document.querySelector('.nogl')")) return check((await b.run("return document.querySelectorAll('.flat a').length")) > 2, "the plain list of projects is missing");
    const n = await b.run("return document.querySelectorAll('.dots button').length"), H = await b.run("return innerHeight"), at = (i) => b.run(`const t=document.querySelector('[data-s=work]').getBoundingClientRect().top+scrollY;return Math.round(t+(.12+${i}*.5)*innerHeight)`);
    const now = () => b.run("const d=[...document.querySelectorAll('.dots button')].findIndex(x=>x.getAttribute('aria-current')==='true'),t=document.querySelector('[data-s=work]').getBoundingClientRect();return {i:d,y:scrollY,left:Math.round(t.bottom)}");
    const put = async (i) => { await b.run(`scrollTo({top:${await at(i)},behavior:'instant'})`); await wait(900); };
    const on = async (i, what) => { const s = await now(), want = await at(i); check(s.i === i, `${what}: shows project ${s.i + 1}, not ${i + 1}`); check(Math.abs(s.y - want) < 6, `${what}: came to rest ${Math.round(s.y - want)}px away from project ${i + 1}`); };
    await put(0);
    await on(0, "arriving");
    if (phone) {
      for (let i = 1; i < 3; i++) { await b.swipe(-150, 0); await on(i, "a swipe to the left"); }
      await b.swipe(150, 0); await on(1, "a swipe to the right");
      await b.swipe(0, -H * 0.3); { const s = await now(); check(s.i > 1, "a swipe up stayed on the same project"); await on(s.i, "a swipe up"); }
      await b.swipe(0, H * 0.3); { const s = await now(); await on(s.i, "a swipe down"); }
      await put(n - 1);
      await b.swipe(-150, 0); await on(n - 1, "a swipe past the last project");
      for (let i = 0; i < 4; i++) await b.swipe(0, -H * 0.55);
    } else {
      for (let i = 1; i < 4; i++) { await b.wheel(0, 100); await on(i, "one step of the wheel"); }
      await b.wheel(0, -100); await on(2, "one step back");
      await b.wheel(100, 0); await on(3, "one step sideways");
      await b.wheel(-100, 0); await on(2, "one step back sideways");
      for (let i = 0; i < 12; i++) await b.wheel(24, 3, 16); await wait(900);
      { const s = await now(); check(s.i > 2, "two fingers sideways did nothing"); await on(s.i, "two fingers sideways"); }
      for (let i = 0; i < 60; i++) await b.wheel(90, 0, 8); await wait(900);
      await on(n - 1, "a long way sideways");
      for (let i = 0; i < 12; i++) await b.wheel(0, 100, 60);
      await wait(900);
    }
    const s = await now();
    check(s.left < H * 0.7, `the next section did not come after the last project (${s.left}px left)`);
  },

  async "no print or label hangs over the edge of a 3D object"(b) {
    const flat = readFileSync(new URL("./flat.js", import.meta.url), "utf8");
    const { identifier } = await b.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.R208_DEV=1" });
    try {
      await b.open("/services");
      const pages = await b.run("return [...new Set([...document.querySelectorAll('main a[href^=\"/service-\"]')].map(a=>a.getAttribute('href')))]");
      check(pages.length === 8, `${pages.length} service pages were found, not 8`);
      for (const at of ["/", ...pages]) {
        await b.open(at);
        if (await b.run("return !!document.querySelector('.nogl')")) return "skipped";
        await b.until("(window.R208_3D||window.R208_PART)?.scene", at + " to draw its object");
        await wait(300);
        const bad = await b.run(`const f=${flat};return f((window.R208_3D||R208_PART).scene,THREE)`);
        check(!bad.length, `${at}: ${bad.map((x) => `${x.over} of ${x.of} corners of a flat face (${x.name || "no name"}, at ${x.at})`).join("; ")}`);
      }
    } finally { await b.send("Page.removeScriptToEvaluateOnNewDocument", { identifier }); }
  },

  async "the key on the home page comes apart, and its labels lead to the services"(b, phone) {
    await b.open("/");
    if (await b.run("return !!document.querySelector('.nogl')")) return "skipped";
    await wait(2500);
    const shown = () => b.run("return [...document.querySelectorAll('.rail button')].findIndex(x=>x.getAttribute('aria-current')==='true')");
    const reach = async (i, what) => { await b.until(`[...document.querySelectorAll('.rail button')].findIndex(x=>x.getAttribute('aria-current')==='true')===${i}`, what, 5000).catch(async (e) => { throw new Error(`${e.message} (it shows ${await shown()})`); }); };
    if (!phone) {
      const { w, h } = await b.run("return {w:innerWidth,h:innerHeight}");
      let open = false;
      for (const x of [0.5, 0.7, 0.62]) { await b.drag(w * x, h * 0.5, 0, -h * 0.42); if ((open = await b.run("return !document.querySelector('#shut').hidden"))) break; }
      check(open, "dragging the key did not open it");
      await wait(900);
      check(await b.run("return !document.querySelector('#shut').hidden"), "the key closed by itself after letting go");
      await b.key("Escape");
      check(await b.run("return document.querySelector('#shut').hidden"), "Escape did not close the key");
    }
    /* scrolling opens it too; every label is then a way in */
    for (const i of [6, 0, 7]) {
      await b.run("scrollTo({top:innerHeight*.9,behavior:'instant'})");
      await wait(1200);
      await b.run(`document.querySelector('.lab[data-i="${i}"]').click()`);
      await reach(i, `the label of service ${i + 1}`);
    }
    for (let i = 0; i < 8; i++) { await b.run(`document.querySelector('.rail button[data-i="${i}"]').click()`); await reach(i, `button ${i + 1} beside the services`); }
    if (!phone) for (const [k, i] of [["v", 4], ["c", 0], ["w", 7]]) { await b.key(k); await reach(i, `the letter ${k}`); }
    check(!b.errors.length, b.errors.join(" | "));
  },

  async "Enter opens the service that is shown"(b, phone) {
    if (phone) return "skipped";
    const at = async (go) => {
      await b.open("/");
      if (await b.run("return !!document.querySelector('.nogl')")) return;
      await wait(2300);
      await b.run("scrollTo({top:document.querySelector('[data-s=services]').getBoundingClientRect().top+scrollY+innerHeight*1.6,behavior:'instant'})");
      await wait(1300);
      await go();
    };
    const enter = async () => { for (const type of ["keyDown", "keyUp"]) await b.send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, ...(type === "keyDown" ? { text: "\r" } : {}) }); };
    const click = async (sel) => { const c = await b.middle(sel); for (const type of ["mousePressed", "mouseReleased"]) await b.send("Input.dispatchMouseEvent", { type, x: c.x, y: c.y, button: "left", clickCount: 1 }); };
    const lands = async (path, what) => { await enter(); await b.until(`location.pathname==='${path}'`, `${what}, then Enter: ${path}`, 6000); };
    await at(async () => { await lands("/service-copywriting", "scrolling to the first service"); });
    await at(async () => { await click('.rail button[data-i="4"]'); await wait(1700); await lands("/service-video-editing", "clicking V"); });
    await at(async () => { await click(".sun"); await wait(700); await lands("/service-copywriting", "clicking the theme button"); });
    /* pressed while the page is still on its way, it must not open whatever is passing by */
    await at(async () => { await b.key("w"); await wait(350); await lands("/service-web-design-development", "pressing W"); });
    await at(async () => { await b.run(`document.querySelector('.rail [aria-current=true]').focus()`); await lands("/service-copywriting", "Tab to the chosen letter"); });
    check(!b.errors.length, b.errors.join(" | "));
  },

  async "in the phone menu the sound choice stands apart, and closing gives the page back"(b, phone) {
    if (!phone) return "skipped";
    await b.open("/about");
    await wait(900);
    await b.run("document.querySelector('#mb').click()");
    await b.until("document.querySelector('#sheet.set')", "the menu to settle", 4000);
    /* a tablet has room for the sound button in the bar, so its menu holds only places to go */
    const tray = await b.run("return !!document.querySelector('.sheet #kit')");
    check(await b.run("return document.querySelector('#view').inert"), "the page behind the open menu can still be reached");
    if (!tray) check(await b.run("const e=document.querySelector('.sheet .extra');return !e.offsetHeight"), "the menu shows an empty tray");
    if (tray) {
      const look = await b.run(`const bg=s=>getComputedStyle(document.querySelector(s)).backgroundColor,tray=document.querySelector('.sheet .extra').getBoundingClientRect(),last=document.querySelector('.sheet nav a:last-child').getBoundingClientRect();
        return {title:document.querySelector('.sheet .kd').innerText,tray:bg('.sheet .extra'),place:bg('.sheet nav a:not([aria-current])'),gap:tray.top-last.bottom}`);
      check(/Key sound/.test(look.title), "the sound choice has no name");
      check(look.tray !== look.place && look.gap >= 16, `the sound choice looks like a menu item (${JSON.stringify(look)})`);
      for (const k of ["mechanical", "mushy", "off", "creamy"]) {
        await b.run(`document.querySelector('#kit [data-k=${k}]').click()`);
        await wait(550);
        const s = await b.run(`const e=document.querySelector('#kit [data-k=${k}]'),r=document.createRange();r.selectNodeContents(e.querySelector('b'));return {on:e.getAttribute('aria-checked'),kept:localStorage.getItem('r208-sound'),air:e.offsetWidth-r.getBoundingClientRect().width,cap:getComputedStyle(e,'::before').opacity}`);
        check(s.on === "true" && s.kept === k && s.cap === "1", `${k} was not chosen (${JSON.stringify(s)})`);
        check(s.air >= 10, `the word ${k} is too wide for its key`);
      }
    }
    await b.run("document.querySelector('#mb').click()");
    await wait(700);
    check(await b.run("return !document.querySelector('#view').inert&&!R208.quiet&&!document.documentElement.classList.contains('still')&&getComputedStyle(document.querySelector('#sheet')).visibility==='hidden'"), "the page is still held after closing the menu");
    check(!b.errors.length, b.errors.join(" | "));
  },

  async "the sound menu works and is remembered"(b) {
    await b.open("/services");
    for (const k of ["mechanical", "mushy", "off", "creamy"]) {
      await b.press("#sb");
      check(await b.run("return document.querySelector('#snd').classList.contains('open')"), "the sound menu did not open");
      const has = await b.run(`const x=[...document.querySelectorAll('#kit button')].find(y=>y.textContent.toLowerCase().includes('${k}'));if(!x)return false;x.click();return x.dataset.k`);
      check(has !== false, `the sound menu has no "${k}"`);
      await wait(120);
      check((await b.run("return localStorage['r208-sound']||''")).includes(has), `"${k}" was not remembered`);
      await b.run("document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");
    }
    check(!b.errors.length, b.errors.join(" | "));
  },

  async "the key on the home page follows the scroll without a jump and stays inside the screen"(b) {
    const { identifier } = await b.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.R208_DEV=1" });
    try {
      await b.open("/");
      if (await b.run("return !window.R208_3D")) return "skipped";
      await wait(2500);
      const [jump, at, side, where] = await b.run(`
        const D=R208_3D,v=new D.THREE.Vector3(),H=innerHeight,W=innerWidth,T=9000,from=performance.now(),rows=[];let side=1e9,where='';
        const edges=()=>{D.sw.updateMatrixWorld(true);for(const i of [1,7])D.parts[i].traverse(o=>{if(!o.isMesh||!o.visible)return;const p=o.geometry.attributes.position,st=Math.max(1,p.count/150|0);for(let k=0;k<p.count;k+=st){v.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld).project(D.cam);const x=(v.x+1)/2*W,y=(1-v.y)/2*D.gl.domElement.clientHeight;if(y<0||y>H)continue;const s=Math.min(x,W-x);if(s<side){side=s;where='part '+i+' at '+Math.round(scrollY)}}})};
        return await new Promise(done=>{const f=()=>{const t=performance.now()-from;edges();rows.push([t,scrollY,-D.sw.position.y*H/10,D.sw.visible]);
          if(t<T){scrollTo({top:H*9*t/T,behavior:'instant'});return requestAnimationFrame(f)}
          let most=0,at=0,j=0;for(let i=0;i<rows.length;i++){while(rows[i][0]-rows[j][0]>160)j++;const a=rows[j],c=rows[i];if(c[0]-a[0]>90&&c[1]-a[1]>30&&a[3]&&c[3]){const r=Math.abs((c[2]-a[2])/(c[1]-a[1]));if(r>most){most=r;at=c[1]}}}
          scrollTo(0,0);done([most,at,side,where])};f()})`);
      check(jump < 3.6, `the key moved ${jump.toFixed(1)} times as fast as the page at ${Math.round(at)}`);
      check(side > 4, `the key came to ${side.toFixed(0)} px from the side of the screen: ${where}`);
    } finally { await b.send("Page.removeScriptToEvaluateOnNewDocument", { identifier }); }
    check(!b.errors.length, b.errors.join(" | "));
  },

  async "on a phone the key, its parts and the names keep clear of the texts and cards"(b, touch) {
    if (!touch) return "skipped";
    await b.open("/contact");
    if (await b.run("return innerWidth>760")) return "skipped";
    const { identifier } = await b.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.R208_DEV=1" });
    try {
      for (const [w, h] of [[375, 553], [393, 671], [320, 568]].slice(0, SLOW > 1 ? 1 : 3)) {
        await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: true });
        await b.open("/");
        if (await b.run("return !window.R208_3D")) return "skipped";
        await wait(1500);
        /* the browser's bars slide away once somebody scrolls: the screen gets taller, the page keeps its measure */
        await b.run("scrollTo(0,60);await new Promise(r=>setTimeout(r,300))");
        await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h + 85, deviceScaleFactor: 1, mobile: true });
        await wait(400);
        const bad = await b.run(`
          const D=R208_3D,v=new D.THREE.Vector3(),H=R208_VP.h,W=innerWidth,bad={},head=document.querySelector('header').getBoundingClientRect().bottom;let names=0;
          const reach=list=>{let up=1e9,low=-1e9;D.sw.updateMatrixWorld(true);if(D.sw.visible)for(const i of list)D.parts[i].traverse(o=>{if(!o.isMesh||!o.visible)return;const p=o.geometry.attributes.position,st=Math.max(1,p.count/150|0);for(let k=0;k<p.count;k+=st){v.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld).project(D.cam);const y=(1-v.y)/2*D.gl.domElement.clientHeight;up=Math.min(up,y);low=Math.max(low,y)}});return[up,low]};
          const seen=e=>{let o=1;for(let n=e;n&&n!==document.body;n=n.parentElement){const c=getComputedStyle(n);if(c.visibility==='hidden')return false;o*=c.opacity}return o>.3};
          const box=e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()},over=(a,c)=>a.bottom>c.top+1&&a.top<c.bottom-1&&a.right>c.left+1&&a.left<c.right-1;
          for(let y=H*.8;y<H*3.4;y+=H*.05){scrollTo({top:y,behavior:'instant'});await new Promise(r=>setTimeout(r,120));
            const labs=[...document.querySelectorAll('.lab b')].filter(seen).map(e=>[e.textContent.slice(1),box(e)]),cards=['all','cap'].map(i=>document.getElementById(i)).filter(seen).map(e=>e.getBoundingClientRect()),keys=[...document.querySelectorAll('.rail button')].filter(seen).map(e=>e.getBoundingClientRect());
            names=Math.max(names,labs.length);
            labs.forEach(([n,r],i)=>{if(r.right>W-6)bad[n+' runs past the side']=y;if(cards.some(c=>over(r,c)))bad[n+' lies on the card']=y;labs.forEach(([m,s],j)=>{if(j>i&&over(r,s))bad[n+' touches '+m]=y})});
            if(keys.some(k=>k.top<head||cards.some(c=>over(k,c))))bad['the letters lie on the header or the card']=y;
            const all=document.getElementById('all');if(seen(all)){const top=all.getBoundingClientRect().top;if(reach([7])[1]>top)bad['the key goes behind What we do']=y}}
          await new Promise(r=>setTimeout(r,900));for(const i of [2,3,4,5,6,7])if(reach([i])[0]<innerHeight-2)bad['part '+(i+1)+' shows below the first card']=scrollY;
          const S=document.querySelector('[data-s=services]');for(let i=0;i<8;i++){scrollTo({top:S.offsetTop+(S.offsetHeight-H)*(.22+(i+.5)*.096),behavior:'instant'});await new Promise(r=>setTimeout(r,700));const c=document.getElementById('cap').getBoundingClientRect(),k=[...document.querySelectorAll('.rail button')].filter(seen).map(e=>e.getBoundingClientRect());if(k.length&&(k[0].top<head||k[7].bottom>c.top))bad['the letters touch the header or card '+(i+1)]=scrollY;for(let j=i+2;j<8;j++)if(reach([j])[0]<innerHeight-2)bad['part '+(j+1)+' shows below card '+(i+1)]=scrollY}
          const P=document.querySelector('[data-s=process]'),title=P.querySelector('h2'),card=P.querySelector('.now');
          for(let k=0;k<=12;k++){scrollTo({top:P.offsetTop+(P.offsetHeight-H)*k*.055,behavior:'instant'});await new Promise(r=>setTimeout(r,k?380:1600));const [up,low]=reach([0,1,2,3,4,5,6,7]),a=title.getBoundingClientRect().bottom,c=card.getBoundingClientRect().top;if(up<a)bad['the parts lie on How a project runs']=scrollY;if(low>c)bad['the parts go behind its card']=scrollY}
          scrollTo(0,0);if(names<8)bad['only '+names+' names were shown']=0;return Object.entries(bad).map(([k,y])=>k+' at '+Math.round(y))`, 180000);
        check(!bad.length, `${w} by ${h}: ${bad.join("; ")}`);
      }
    } finally { await b.send("Page.removeScriptToEvaluateOnNewDocument", { identifier }); await b.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: SLOW > 1 ? 0.5 : 1, mobile: true }).catch(() => {}); }
    check(!b.errors.length, b.errors.join(" | "));
  },

  async "the object on a service page turns with a sideways drag and lets the page scroll"(b, phone) {
    const { identifier } = await b.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.R208_DEV=1" });
    try {
      for (const at of ["/service-web-design-development", "/service-copywriting"]) {
        await b.open(at);
        /* without a graphics card the site shows a picture instead, on purpose */
        if (await b.run("const g=document.createElement('canvas').getContext('webgl'),e=g&&g.getExtension('WEBGL_debug_renderer_info');return !g||/swiftshader|llvmpipe|softpipe|basic render|software/i.test(e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'')")) {
          check(await b.run("return !!document.querySelector('.spin').offsetHeight&&!document.querySelector('.spin.live')"), `${at}: neither the object nor its picture is there`);
          return "skipped";
        }
        await b.until("window.R208_PART", "the object");
        await wait(1500);
        const c = await b.middle(".spin"), way = () => b.run("return R208_PART.state().y");
        const was = await way(), top = await b.run("return scrollY");
        await b.drag(c.x - c.w * 0.2, c.y, c.w * 0.4, 0);
        check(Math.abs((await way()) - was) > 0.4, `${at}: a sideways drag turned it by only ${Math.abs((await way()) - was).toFixed(2)}`);
        check(Math.abs((await b.run("return scrollY")) - top) < 5, `${at}: a sideways drag moved the page`);
        if (phone) await b.drag(c.x, c.y, 0, -260); else await b.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: c.x, y: c.y, deltaX: 0, deltaY: 300 });
        await wait(900);
        check((await b.run("return scrollY")) - top > 100, `${at}: the page did not scroll with the pointer on the object`);
      }
    } finally { await b.send("Page.removeScriptToEvaluateOnNewDocument", { identifier }); }
    check(!b.errors.length, b.errors.join(" | "));
  },

  async "everybody and everything in the Room can be pressed"(b) {
    const { identifier } = await b.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.R208_DEV=1" });
    try {
      await b.open("/room");
      await b.until("document.querySelector('.room3d')?.contentWindow.R208_ROOM||document.querySelector('.room3d')?.contentWindow.document.querySelector('#stage .none,.nogl')", "the Room", 30000);
      const room = (code) => b.run(`const w=document.querySelector('.room3d').contentWindow,d=w.document;${code}`);
      /* looks again and again instead of once: a slow computer answers later, not never */
      const comes = async (code, ms) => { for (const end = Date.now() + ms * SLOW; Date.now() < end; await wait(80)) if (await room(code)) return true; return false; };
      if (!(await room("return !!w.R208_ROOM"))) return "skipped";
      await wait(600);
      const people = await room("return d.querySelectorAll('#roster button').length"), zones = await room("return d.querySelectorAll('.zone').length");
      check(people === 11, `${people} people in the list, not 11`);
      for (let i = 0; i < zones; i++) { await room(`d.querySelectorAll('.zone')[${i}].click()`); await wait(180); }
      const games = [], asked = SLOW > 1 ? [0, 4, people - 1] : [...Array(people).keys()]; // drawing the Room without a graphics card takes very long
      for (const i of asked) {
        await room(`d.querySelectorAll('#roster button')[${i}].click()`);
        await comes("return !d.querySelector('#card').hidden&&!!d.querySelector('#cTitle').textContent", 1500);
        await wait(250);
        const c = await room("return {open:!d.querySelector('#card').hidden,name:d.querySelector('#cTitle').textContent,play:!d.querySelector('#cPlay').hidden}");
        check(c.open && c.name, `person ${i + 1} opened no card`);
        if (!c.play) continue;
        const before = await room("return [...d.querySelectorAll('.bubble')].map(x=>x.textContent).join('|')+d.querySelector('#toast').textContent");
        await room("d.querySelector('#cPlay').click()");
        /* some answer in words instead of with a game */
        const said = await comes(`return !d.querySelector('#play').hidden&&d.querySelector('#play').getClientRects().length>0||[...d.querySelectorAll('.bubble')].map(x=>x.textContent).join('|')+d.querySelector('#toast').textContent!==${JSON.stringify(before)}`, 4000);
        await wait(400);
        games.push(`${c.name}${said ? "" : " (nothing happened)"}`);
        await room("d.querySelector('#pExit').click()");
        await wait(250);
      }
      check(games.length === asked.length && !games.some((g) => /nothing/.test(g)), "not everybody answered: " + games.join(", "));
      const was = await room("return d.querySelector('#stage canvas')&&w.R208_ROOM.renderer.info.render.frame");
      check(await comes(`return w.R208_ROOM.renderer.info.render.frame>${was}+${SLOW > 1 ? 0 : 5}`, 3000), "the picture stands still");
      await b.press(".sun"); await wait(1600); await b.press(".sun"); await wait(300);
      check(!b.errors.length, b.errors.join(" | "));
    } finally { await b.send("Page.removeScriptToEvaluateOnNewDocument", { identifier }); }
  },

  async "no address shows .html"(b) {
    for (const at of ["/services.html", "/index.html", "/room.html"]) { await b.send("Page.navigate", { url: BASE + at }); await b.until(`location.pathname===${JSON.stringify({ "/services.html": "/services", "/index.html": "/", "/room.html": "/room" }[at])}`, at + " to move"); }
    const last = b.seen.slice(-3).concat(b.seen.filter((u) => /\.html/.test(new URL(u).pathname) && u.startsWith(BASE)));
    check(!last.some((u) => /\.html/.test(new URL(u).pathname)), "seen in the address bar: " + last.join(", "));
  },

  async "pointing at a link and then pressing it asks for the page once"(b) {
    await b.open("/about");
    const asked = [];
    b.on["Network.requestWillBeSent"] = (p) => { if (new URL(p.request.url).pathname === "/terms" && !refresh(p.type)) asked.push(p.type); };
    await b.run(`const a=document.querySelector('a[href="/terms"]');a.focus();a.dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));await new Promise(r=>setTimeout(r,250));a.click()`);
    await b.until("location.pathname==='/terms'", "the page");
    await b.ready("the page");
    delete b.on["Network.requestWillBeSent"];
    check(asked.length === 1, `it was asked for ${asked.length} times (${asked.join(", ")})`);
  },

  async "the keyboard goes round again while a page is slow, and always finishes"(b) {
    await b.open("/about");
    await b.run(`window.__k=[];const P=Element.prototype.animate;Element.prototype.animate=function(k){if(k.length===4&&/9\\.5%/.test(k[1].transform))__k.push(performance.now());return P.apply(this,arguments)}`);
    let held = 0;
    b.on["Fetch.requestPaused"] = async (p) => { held++; await wait(3500); b.send("Fetch.continueRequest", { requestId: p.requestId }).catch(() => {}); };
    await b.send("Network.setCacheDisabled", { cacheDisabled: true });
    await b.send("Fetch.enable", { patterns: [{ urlPattern: "*/terms*" }] });
    await b.press('a[href="/terms"]');
    await b.until("location.pathname==='/terms'", "the slow page");
    await b.ready("the slow page");
    await b.send("Fetch.disable");
    await b.send("Network.setCacheDisabled", { cacheDisabled: false });
    const presses = await b.run("return window.__k?__k.length:-1");
    check(held === 1, "the slow page was asked for " + held + " times");
    check(presses >= 8, `the keys were pressed ${presses} times; a slow page needs at least two rounds`);
    check(presses % 4 === 0, `the keys stopped in the middle of a round (${presses} presses)`);
  },

  async "light and dark can be switched and are remembered"(b) {
    await b.open("/about");
    const was = await b.run("return document.documentElement.dataset.theme");
    await b.press(".sun");
    await b.until(`document.documentElement.dataset.theme!=='${was}'`, "the theme to change", 3000);
    const now = await b.run("return document.documentElement.dataset.theme");
    /* two quick clicks are two changes, also while the first one is still spreading */
    await b.run("const s=document.querySelector('.sun');s.click();s.click()");
    await wait(900);
    check((await b.run("return document.documentElement.dataset.theme")) === now, "two quick clicks did not cancel out");
    await b.open("/services");
    check((await b.run("return document.documentElement.dataset.theme")) === now, "the theme was forgotten");
  },

  async "the menu and the keyboard work"(b, phone) {
    await b.open("/projects");
    if (await b.run("return !!document.querySelector('#mb').getClientRects().length")) {
      await b.press("#mb");
      await b.until("document.querySelector('#sheet').classList.contains('open')", "the menu");
      await b.press('#sheet a[href="/about"]');
      await b.until("location.pathname==='/about'", "the menu link");
    } else {
      await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
      check(await b.run("return document.activeElement.className==='skip'"), "the first Tab should reach the skip link");
    }
  },

  /* from here on something is written, so never on the real site */
  async "the contact form checks, sends once and says so"(b) {
    if (!LOCAL) return "skipped";
    await b.open("/contact");
    await b.press("main form .btn.go");
    check(/name/i.test(await b.run("return document.querySelector('main form .said').textContent")), "an empty form was not explained");
    let sent = 0;
    b.on["Fetch.requestPaused"] = async (p) => { sent++; await wait(400); b.send("Fetch.continueRequest", { requestId: p.requestId }).catch(() => {}); };
    await b.send("Fetch.enable", { patterns: [{ urlPattern: "*/api/contact" }] });
    await b.run(`const f=document.querySelector('main form');f.elements.name.value='Browser Test';f.elements.email.value='test@example.com';f.elements.message.value='Hello '+Math.random();f.requestSubmit();f.requestSubmit();f.querySelector('.btn.go').click()`);
    await b.until("/Message sent/.test(document.querySelector('main form .said').textContent)", "the thank-you message");
    await b.send("Fetch.disable");
    check(sent === 1, `one message was sent ${sent} times`);
  },
};

const sizes = process.argv[2] ? [process.argv[2]] : Object.keys(SIZES);
let failed = 0;
await Promise.all(sizes.map(async (size) => {
  let b = await browser(size);
  for (const [name, run] of Object.entries(tests)) {
    if (process.argv[3] && !new RegExp(process.argv[3]).test(name)) continue;
    const t = Date.now();
    let late;
    const limit = new Promise((_, no) => { late = setTimeout(() => no(new Error(`Not finished after ${MOST / 60000} minutes`)), MOST); });
    try { const r = await Promise.race([run(b, size !== "desktop"), limit]); console.log(`${r === "skipped" ? "-" : "✔"} ${size}: ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); }
    catch (e) { failed++; console.log(`✖ ${size}: ${name}\n    ${e.message}`); if (process.env.GITHUB_ACTIONS) console.log(`::error title=${size} - ${name.replace(/[,:]/g, "")}::${e.message.replace(/\s+/g, " ")}`); if (/^Not finished/.test(e.message)) { await b.close(); b = await browser(size); } else await b.send("Fetch.disable").catch(() => {}); }
    finally { clearTimeout(late); }
  }
  await b.close();
}));
if (failed) console.log(`${failed} failed`);
process.exit(failed ? 1 : 0);
