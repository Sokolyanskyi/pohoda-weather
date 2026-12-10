#!/usr/bin/env node
/**
 * Dev-проверка Windows-приложения: запускает Electron с отладочным портом,
 * открывает менеджер виджетов, добавляет виджет и снимает скриншоты окон в
 * папку shots/. Только для разработки, в сборку не попадает.
 *
 * Запуск: node scripts/dev-shot.mjs
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const shots = path.join(root, "shots");
const electron = path.join(root, "node_modules", "electron", "dist", "electron.exe");
const userData = path.join(process.env.LOCALAPPDATA || root, "Temp", "opencode", "pohoda-test");
const port = 9333;

mkdirSync(shots, { recursive: true });

const child = spawn(electron, [".", `--remote-debugging-port=${port}`, `--user-data-dir=${userData}`], {
  cwd: root,
  stdio: "ignore",
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function targets() {
  const response = await fetch(`http://127.0.0.1:${port}/json`);
  return response.json();
}

async function waitFor(predicate, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const list = await targets();
      const found = list.find(predicate);
      if (found) return found;
    } catch {
      // порт ещё не поднялся
    }
    await wait(400);
  }
  throw new Error("target not found");
}

async function connect(target) {
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      id += 1;
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  return { ws, send };
}

async function evaluate(target, expression) {
  const { ws, send } = await connect(target);
  const result = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  ws.close();
  return result.result?.result?.value;
}

async function shot(target, name) {
  const { ws, send } = await connect(target);
  await send("Page.enable");
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
  ws.close();
  if (result.result?.data) {
    writeFileSync(path.join(shots, name), Buffer.from(result.result.data, "base64"));
    console.log("shot", name);
  } else {
    console.log("shot failed", name, JSON.stringify(result).slice(0, 200));
  }
}

try {
  const app = await waitFor((target) => target.type === "page" && target.url.startsWith("http://127.0.0.1"));
  console.log("app window", app.url);
  await wait(1500);

  await evaluate(
    app,
    `window.pohoda.global({place:{id:'g:703448',name:'Kyiv',country:'Ukraine',countryCode:'UA',lat:50.45,lon:30.52,timezone:'Europe/Kyiv'}})`,
  );
  await wait(300);
  await shot(app, "app.png");

  await evaluate(app, "window.pohoda.openManage()");
  const manage = await waitFor((target) => target.type === "page" && target.url.includes("manage.html"));
  console.log("manage window", manage.url);
  await wait(2500);
  await shot(manage, "manage.png");

  if (process.argv.length > 2) {
    for (const arg of process.argv.slice(2)) {
      await evaluate(manage, `window.pohoda.add(${Number(arg)})`);
    }
  } else {
    await evaluate(manage, "window.pohoda.add(1)");
    await evaluate(manage, "window.pohoda.add(3)");
    await evaluate(manage, "window.pohoda.add(10)");
  }
  await wait(6000);

  const pages = await targets();
  const widgets = pages.filter((target) => target.type === "page" && target.url.includes("widget.html"));
  console.log("widget windows", widgets.length);
  let index = 0;
  for (const widget of widgets) {
    await shot(widget, `widget-${index}.png`);
    index += 1;
  }

  await wait(800);
  await shot(manage, "manage-list.png");
} catch (error) {
  console.error(String(error));
} finally {
  child.kill();
  await wait(500);
  process.exit(0);
}
