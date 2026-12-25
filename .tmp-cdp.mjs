import { spawn } from "node:child_process";
import { writeFileSync, rmSync } from "node:fs";

const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const profile = "D:\\keuangan\\.chrome-cdp";
const port = 9333;
const child = spawn(chrome, [
  "--headless=new", "--disable-gpu", "--no-first-run", "--no-sandbox",
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`,
  "--window-size=1366,1000", "http://localhost:3000/finance",
], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let target;
for (let i = 0; i < 100 && !target; i += 1) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    target = list.find((t) => t.type === "page" && t.url.includes("/finance"));
  } catch {}
  if (!target) await sleep(250);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res) => ws.addEventListener("open", res, { once: true }));
let id = 0;
const pending = new Map();
const logs = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === "Runtime.exceptionThrown") logs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
});
const send = (method, params = {}) => { const i = ++id; ws.send(JSON.stringify({ id: i, method, params })); return new Promise((r) => pending.set(i, r)); };
const evalJs = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
const shot = async (name) => {
  const res = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`D:\\keuangan\\.tmp-${name}.png`, Buffer.from(res.result.data, "base64"));
};
const clickCard = async (index) => {
  const rect = await evalJs(`(() => { const r = document.querySelectorAll('.bill-card')[${index}].getBoundingClientRect(); return { x: r.left + 180, y: r.top + 30 }; })()`);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: rect.x, y: rect.y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: rect.x, y: rect.y, button: "left", clickCount: 1 });
};

await send("Page.enable");
await send("Runtime.enable");
let count = 0;
for (let i = 0; i < 120; i += 1) {
  count = await evalJs("document.querySelectorAll('.bill-card').length") || 0;
  if (count > 1) break;
  await sleep(250);
}
await sleep(12000);
await shot("0-stack");
await clickCard(0);
await sleep(900);
await shot("1-open");
await clickCard(1);
await sleep(900);
await shot("2-open-second");

console.log(JSON.stringify({ count, expanded: await evalJs("Array.from(document.querySelectorAll('.bill-card')).slice(0,4).map(c => ({cls: c.className, h: Math.round(c.getBoundingClientRect().height), top: Math.round(c.getBoundingClientRect().top), detail: c.querySelector('.bill-card__meta--primary')?.innerText.replace(/\\n/g, ': '), fields: c.querySelector('.bill-card__fields')?.innerText.replace(/\\n/g, ': ')}))"), logs }, null, 2));
ws.close();
child.kill();
try { rmSync(profile, { recursive: true, force: true }); } catch {}
process.exit(0);
