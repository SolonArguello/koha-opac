// Rendimiento del OPAC (Core Web Vitals de laboratorio) con Chrome DevTools Protocol, sin dependencias.
// Mide por página: TTFB, primer contenido (FCP), contenido principal (LCP), desplazamiento acumulado
// del diseño (CLS), carga completa y peso transferido. Repite cada página N veces y reporta la mediana.
// Uso: node rendimiento.mjs [repeticiones=3]   Variables: OPAC_URL, CHROME, MOVIL=1 (teléfono + red 4G lenta)
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OPAC = (process.env.OPAC_URL || "http://localhost:8081") + "/cgi-bin/koha/";
const REPS = Number(process.argv[2] || 3);
const MOVIL = process.env.MOVIL === "1";
const PAGINAS = process.env.PAGINAS ? process.env.PAGINAS.split(",") : ["opac-main.pl", "opac-search.pl?q=rulfo", "opac-detail.pl?biblionumber=111", "opac-search.pl", "opac-user.pl"];
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const perfil = mkdtempSync(join(tmpdir(), "opac-rend-"));
const chrome = spawn(process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  ["--headless=new", "--remote-debugging-port=9336", `--user-data-dir=${perfil}`, "--no-first-run", "about:blank"], { stdio: "ignore" });

let ws, n = 0; const p = new Map(); const eventos = [];
const cdp = (method, params = {}) => new Promise((ok) => { p.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });

// Se inyecta antes de que cargue cada página: registra LCP y CLS con PerformanceObserver
const OBSERVADOR = `
  window.__m = { lcp: 0, cls: 0, saltos: [] }; window.__depurar = ${process.env.DEPURAR === "1"};
  new PerformanceObserver(l => l.getEntries().forEach(e => window.__m.lcp = e.startTime)).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) { window.__m.cls += e.value;
    window.__m.saltos.push((e.sources || []).map(s => (s.node ? (s.node.id ? "#" + s.node.id : (s.node.className && s.node.className.baseVal === undefined ? "." + String(s.node.className).split(" ")[0] : s.node.nodeName)) : "?")
      + (window.__depurar ? "[y " + Math.round(s.previousRect.y) + "→" + Math.round(s.currentRect.y) + ", alto " + Math.round(s.previousRect.height) + "→" + Math.round(s.currentRect.height) + "]" : "")).join(",") + " " + e.value.toFixed(3) + (window.__depurar ? " @" + Math.round(e.startTime) + "ms" : "")); } }))
    .observe({ type: "layout-shift", buffered: true });`;

const mediana = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

try {
  let pag;
  for (let i = 0; i < 40 && !pag; i++) { try { pag = (await (await fetch("http://127.0.0.1:9336/json")).json()).find((t) => t.type === "page"); } catch {} await espera(250); }
  ws = new WebSocket(pag.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && p.has(d.id)) { p.get(d.id)(d.result); p.delete(d.id); } else if (d.method) eventos.push(d); };
  await cdp("Page.enable"); await cdp("Network.enable"); await cdp("Runtime.enable");
  await cdp("Page.addScriptToEvaluateOnNewDocument", { source: OBSERVADOR });
  if (MOVIL) {
    await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
    // "4G lenta" de Lighthouse: 150 ms de latencia, 1.6 Mbps bajada, 750 kbps subida; CPU 4 veces más lenta
    await cdp("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
    await cdp("Emulation.setCPUThrottlingRate", { rate: 4 });
  } else {
    await cdp("Emulation.setDeviceMetricsOverride", { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  }
  console.log(`Perfil: ${MOVIL ? "teléfono 390×844, 4G lenta, CPU ×4" : "escritorio 1366×900, red local"} · mediana de ${REPS} cargas (la 1.ª sin caché)\n`);
  console.log("página".padEnd(34) + "TTFB   FCP    LCP    CLS    carga  KB");
  for (const ruta of PAGINAS) {
    const filas = [];
    let saltos = [];
    for (let r = 0; r < REPS; r++) {
      if (r === 0) await cdp("Network.clearBrowserCache");
      eventos.length = 0;
      await cdp("Page.navigate", { url: OPAC + ruta });
      for (let i = 0; i < 160 && !eventos.some((e) => e.method === "Page.loadEventFired"); i++) await espera(100);
      await espera(2500); // deja terminar novedades, portadas y reacomodos tardíos
      const kb = eventos.filter((e) => e.method === "Network.loadingFinished").reduce((a, e) => a + e.params.encodedDataLength, 0) / 1024;
      const v = (await cdp("Runtime.evaluate", { returnByValue: true, expression: `(() => { const nav = performance.getEntriesByType("navigation")[0];
        const fcp = performance.getEntriesByName("first-contentful-paint")[0];
        return { ttfb: nav.responseStart, fcp: fcp ? fcp.startTime : 0, lcp: window.__m.lcp, cls: window.__m.cls, carga: nav.loadEventEnd, saltos: window.__m.saltos }; })()` })).result.value;
      filas.push({ ...v, kb });
      if (v.saltos.length) saltos = v.saltos;
    }
    const m = (k) => mediana(filas.map((f) => f[k]));
    console.log(ruta.split("?")[0].padEnd(16) + (ruta.includes("?") ? ruta.split("?")[1].slice(0, 17) : "").padEnd(18)
      + [m("ttfb"), m("fcp"), m("lcp")].map((x) => String(Math.round(x)).padStart(5) + " ").join("")
      + m("cls").toFixed(3).padStart(6) + " " + String(Math.round(m("carga"))).padStart(6) + " " + String(Math.round(filas[0].kb)).padStart(5));
    console.log("    CLS por carga (1.ª sin caché): " + filas.map((f) => f.cls.toFixed(3)).join(" · "));
    if (saltos.length) console.log("    saltos de diseño: " + saltos.slice(0, 5).join(" | "));
  }
  console.log("\nReferencia (Google, percentil 75): LCP ≤ 2500 ms bueno · CLS ≤ 0.1 bueno · TTFB ≤ 800 ms bueno");
} finally { chrome.kill(); setTimeout(() => process.exit(0), 300); }
