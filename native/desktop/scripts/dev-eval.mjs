#!/usr/bin/env node
/**
 * Dev-диагностика: запускает приложение с отладочным портом, находит окно по
 * подстроке URL, выполняет выражение и печатает результат. Только для разработки.
 *
 * Запуск: node scripts/dev-eval.mjs widget.html "document.title"
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const electron = path.join(root, "node_modules", "electron", "dist", "electron.exe");
const userData = path.join(process.env.LOCALAPPDATA || root, "Temp", "opencode", "pohoda-test");
const port = 9333;
const match = process.argv[2] || "widget.html";
const expression = process.argv[3] || "document.title";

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
      const found = (await targets()).find(predicate);
      if (found) return found;
    } catch {
      // порт ещё не поднялся
    }
    await wait(400);
  }
  throw new Error("target not found");
}

function connect(target) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    let id = 0;
    const pending = new Map();
    ws.addEventListener("open", () => {
      resolve({
        ws,
        send: (method, params = {}) =>
          new Promise((done) => {
            id += 1;
            pending.set(id, done);
            ws.send(JSON.stringify({ id, method, params }));
          }),
      });
    });
    ws.addEventListener("error", reject, { once: true });
    ws.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        pending.get(message.id)(message);
        pending.delete(message.id);
      }
    });
  });
}

try {
  if (match.includes("manage")) {
    // Менеджер открывается из главного окна: сначала находим приложение.
    const appTarget = await waitFor((item) => item.type === "page" && item.url.startsWith("http://127.0.0.1"));
    const { ws: appWs, send: appSend } = await connect(appTarget);
    await appSend("Runtime.evaluate", { expression: "window.pohoda.openManage()" });
    appWs.close();
  }
  const target = await waitFor((item) => item.type === "page" && item.url.includes(match));
  await wait(1500);
  const { ws, send } = await connect(target);
  const result = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  console.log(JSON.stringify(result.result?.result?.value ?? result.result, null, 2));
  ws.close();
} catch (error) {
  console.error(String(error));
} finally {
  child.kill();
  await wait(400);
  process.exit(0);
}
