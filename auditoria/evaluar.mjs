// Evalúa una expresión JS en una página del OPAC con Chrome sin sesión (perfil limpio).
// Uso: node evaluar.mjs <ruta> <expresión>   ej.: node evaluar.mjs opac-main.pl "document.title"
// Variables opcionales: OPAC_URL (por defecto http://localhost:8081), CHROME (ruta a chrome.exe)
// ANCHO (ancho de ventana en px, por defecto 1366) y MOVIL=1 (emula un teléfono de 390×844).
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [ruta, expr] = process.argv.slice(2);
const OPAC = process.env.OPAC_URL || "http://localhost:8081";
const perfil = mkdtempSync(join(tmpdir(), "opac-ev-"));
const chrome = spawn(process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  ["--headless=new", "--remote-debugging-port=9334", `--user-data-dir=${perfil}`, "--no-first-run",
   `--window-size=${process.env.ANCHO || 1366},900`, "about:blank"], { stdio: "ignore" });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, n = 0; const p = new Map();
const cdp = (method, params = {}) => new Promise((ok) => { p.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
try {
  let pag;
  for (let i = 0; i < 40 && !pag; i++) { try { pag = (await (await fetch("http://127.0.0.1:9334/json")).json()).find((t) => t.type === "page"); } catch {} await espera(250); }
  ws = new WebSocket(pag.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && p.has(d.id)) { p.get(d.id)(d.result); p.delete(d.id); } };
  await cdp("Page.enable");
  if (process.env.MOVIL === "1") await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  await cdp("Page.navigate", { url: OPAC + "/cgi-bin/koha/" + ruta });
  await espera(5000);
  const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  console.log(typeof r.result.value === "string" ? r.result.value : JSON.stringify(r.result.value ?? r.exceptionDetails, null, 1));
} finally { chrome.kill(); setTimeout(() => process.exit(0), 300); }
