// Auditoría del OPAC con Chrome DevTools Protocol (sin dependencias; Node 22+ por WebSocket global).
// Abre Chrome sin ventana con un perfil limpio (sin sesión) y comprueba:
//   A/D. Teléfono 390×844 (DPR 3, táctil): desborde horizontal, objetivos táctiles < 24 px y axe-core.
//   B.   Ventana de inicio de sesión: apertura con Enter, foco atrapado, Esc y retorno del foco, axe-core.
//   C.   Árbol de accesibilidad (lo que recibe un lector de pantalla): regiones, títulos, controles sin nombre.
// axe-core 4.10.2 se descarga de cdnjs; reglas: WCAG 2.0/2.1 A y AA, WCAG 2.2 AA y buenas prácticas.
// Uso: node comprobar.mjs <carpeta-salida>   (deja capturas .png e informe.txt)
// Variables opcionales: OPAC_URL (por defecto http://localhost:8081) y CHROME (ruta a chrome.exe).
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SALIDA = process.argv[2] || ".";
const BASE = (process.env.OPAC_URL || "http://localhost:8081") + "/cgi-bin/koha/";
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PUERTO = 9333;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const informe = [];
const log = (...a) => { const t = a.join(" "); informe.push(t); console.log(t); };

const perfil = mkdtempSync(join(tmpdir(), "opac-cdp-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`,
  "--no-first-run", "--disable-gpu", "about:blank"], { stdio: "ignore" });

let ws, id = 0;
const pendientes = new Map();
const eventos = [];
function cdp(method, params = {}) {
  return new Promise((ok, mal) => {
    const n = ++id;
    pendientes.set(n, { ok, mal });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
}
async function conectar() {
  for (let i = 0; i < 40; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PUERTO}/json`)).json();
      const pag = lista.find((t) => t.type === "page");
      if (pag) {
        ws = new WebSocket(pag.webSocketDebuggerUrl);
        await new Promise((r) => (ws.onopen = r));
        ws.onmessage = (m) => {
          const d = JSON.parse(m.data);
          if (d.id && pendientes.has(d.id)) {
            const p = pendientes.get(d.id); pendientes.delete(d.id);
            d.error ? p.mal(new Error(d.error.message)) : p.ok(d.result);
          } else if (d.method) eventos.push(d);
        };
        return;
      }
    } catch {}
    await espera(250);
  }
  throw new Error("Chrome no respondió");
}
const evaluar = async (expr) => {
  const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || "error JS");
  return r.result.value;
};
async function ir(ruta, extra = 2500) {
  eventos.length = 0;
  await cdp("Page.navigate", { url: BASE + ruta });
  for (let i = 0; i < 60 && !eventos.some((e) => e.method === "Page.loadEventFired"); i++) await espera(250);
  await espera(extra);
}
async function captura(nombre, completa = true) {
  const r = await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: completa });
  writeFileSync(join(SALIDA, nombre), Buffer.from(r.data, "base64"));
}
async function tecla(key, code, keyCode, shift = false) {
  const mods = shift ? 8 : 0;
  await cdp("Input.dispatchKeyEvent", { type: "rawKeyDown", key, code, windowsVirtualKeyCode: keyCode, modifiers: mods });
  await cdp("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: keyCode, modifiers: mods });
  await espera(250);
}
const foco = () => evaluar(`(() => { const a = document.activeElement; if (!a || a === document.body) return "body";
  return (a.id ? "#" + a.id : a.tagName.toLowerCase()) + " «" + (a.getAttribute("aria-label") || a.textContent || a.value || a.placeholder || "").trim().replace(/\\s+/g, " ").slice(0, 40) + "»"
    + (a.closest(".modal") ? " [en ventana]" : ""); })()`);

let AXE;
async function auditar(etiqueta) {
  await evaluar(AXE + ";true");
  const r = await evaluar(`axe.run(document, { runOnly: { type: "tag", values: ["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa","best-practice"] } })
    .then(r => ({ pasan: r.passes.length, v: r.violations.map(v => v.impact + " " + v.id + " x" + v.nodes.length + " → " + v.nodes.slice(0,2).map(n => n.target.join(" ")).join(" ; ")) }))`);
  log(`  axe ${etiqueta}: ${r.v.length} violaciones, ${r.pasan} reglas pasan${r.v.length ? "\n    - " + r.v.join("\n    - ") : ""}`);
}

async function main() {
  await conectar();
  await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("Accessibility.enable");
  AXE = await (await fetch("https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js")).text();

  // ---------- A y D: teléfono real (390×844, DPR 3, táctil) ----------
  log("== A/D. Teléfono 390×844 (DPR 3, táctil), sin sesión");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const paginas = [["opac-main.pl", "movil-inicio.png"], ["opac-search.pl?q=rulfo", "movil-resultados.png"],
    ["opac-detail.pl?biblionumber=111", "movil-ficha.png"], ["opac-search.pl", "movil-avanzada.png"], ["opac-user.pl", "movil-login.png"]];
  for (const [ruta, archivo] of paginas) {
    await ir(ruta, 3500);
    await evaluar("window.scrollTo(0,0); true");
    const m = await evaluar(`(() => {
      const ancho = innerWidth, doc = document.documentElement.scrollWidth;
      const anchos = [...document.querySelectorAll("body *")].filter(e => { const r = e.getBoundingClientRect(); return r.right > ancho + 1 && r.width > 0 && getComputedStyle(e).visibility !== "hidden"; })
        .slice(0, 4).map(e => (e.id ? "#" + e.id : e.tagName.toLowerCase() + "." + [...e.classList].slice(0,2).join(".")) + " (" + Math.round(e.getBoundingClientRect().right) + "px)");
      const chicos = [...document.querySelectorAll("a[href], button, input:not([type=hidden]), select, [role=button]")].filter(e => {
        const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === "hidden") return false;
        if (e.closest(".results_summary, p, li .title_resp_stmt") && e.tagName === "A") return false; // enlaces dentro de texto: exentos (WCAG 2.5.8)
        return r.width < 24 || r.height < 24; }).map(e => (e.id ? "#" + e.id : e.tagName.toLowerCase()) + " «" + (e.getAttribute("aria-label") || e.textContent || e.value || "").trim().replace(/\\s+/g," ").slice(0,25) + "» " + Math.round(e.getBoundingClientRect().width) + "×" + Math.round(e.getBoundingClientRect().height));
      return { ancho, doc, desborda: doc > ancho + 1, anchos, chicos: chicos.slice(0, 8), nchicos: chicos.length };
    })()`);
    log(`- ${ruta}: viewport ${m.ancho}px, documento ${m.doc}px → ${m.desborda ? "SE DESBORDA: " + m.anchos.join(", ") : "sin desborde horizontal"}`);
    log(`  objetivos táctiles < 24px: ${m.nchicos}${m.nchicos ? " → " + m.chicos.join(" | ") : ""}`);
    await auditar("(móvil)");
    await captura(archivo);
  }

  // ---------- B: ventana de inicio de sesión (escritorio, sin sesión) ----------
  log("\n== B. Ventana de inicio de sesión (1366×900, sin sesión)");
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: false });
  await cdp("Emulation.setDeviceMetricsOverride", { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  await ir("opac-main.pl", 3000);
  await evaluar("document.querySelector('.loginModal-trigger').focus(); true");
  log("  foco antes de abrir: " + await foco());
  await tecla("Enter", "Enter", 13);
  await espera(800);
  const abierta = await evaluar(`(() => { const m = document.getElementById("loginModal"); return m && getComputedStyle(m).display !== "none" && m.classList.contains("show"); })()`);
  log("  ventana abierta con Enter: " + abierta);
  log("  foco al abrir: " + await foco());
  await captura("login-ventana.png", false);
  await auditar("(ventana abierta)");
  const recorrido = [];
  for (let i = 0; i < 9; i++) { await tecla("Tab", "Tab", 9); recorrido.push(await foco()); }
  log("  Tab ×9: " + recorrido.join(" → "));
  const fuera = recorrido.filter((f) => !f.includes("[en ventana]"));
  log("  foco atrapado en la ventana: " + (fuera.length === 0 ? "sí" : "NO, salió a: " + fuera.join(", ")));
  await tecla("Tab", "Tab", 9, true);
  log("  Shift+Tab: " + await foco());
  await tecla("Escape", "Escape", 27);
  await espera(700);
  const cerrada = await evaluar(`!document.getElementById("loginModal").classList.contains("show")`);
  log("  Esc cierra: " + cerrada + " · foco regresa a: " + await foco());

  // ---------- C: lo que anuncia un lector de pantalla ----------
  log("\n== C. Árbol de accesibilidad (lo que lee un lector de pantalla) — inicio");
  await ir("opac-main.pl", 3500);
  const { nodes } = await cdp("Accessibility.getFullAXTree");
  const val = (n, k) => n[k]?.value ?? "";
  const regiones = nodes.filter((n) => ["banner", "navigation", "main", "contentinfo", "search", "region", "complementary", "form"].includes(val(n, "role")) && !n.ignored)
    .map((n) => `${val(n, "role")}${val(n, "name") ? " «" + val(n, "name") + "»" : ""}`);
  log("  regiones: " + regiones.join(" | "));
  const titulos = nodes.filter((n) => val(n, "role") === "heading" && !n.ignored)
    .map((n) => `h${(n.properties || []).find((p) => p.name === "level")?.value.value ?? "?"} ${val(n, "name").slice(0, 45)}`);
  log("  títulos en orden:\n    " + titulos.join("\n    "));
  const sinNombre = nodes.filter((n) => ["link", "button", "textbox", "combobox", "image", "searchbox"].includes(val(n, "role")) && !n.ignored && !String(val(n, "name")).trim())
    .map((n) => val(n, "role"));
  log("  controles o imágenes sin nombre accesible: " + (sinNombre.length ? sinNombre.length + " (" + sinNombre.join(", ") + ")" : "ninguno"));
  const cabecera = nodes.filter((n) => ["link", "button", "combobox", "textbox", "searchbox"].includes(val(n, "role")) && !n.ignored).slice(0, 14)
    .map((n) => `${val(n, "role")} «${String(val(n, "name")).slice(0, 40)}»`);
  log("  primeros controles anunciados:\n    " + cabecera.join("\n    "));

  writeFileSync(join(SALIDA, "informe.txt"), informe.join("\n"));
}

main().catch((e) => log("ERROR: " + e.stack)).finally(() => { try { ws?.close(); } catch {} chrome.kill(); setTimeout(() => process.exit(0), 500); });
