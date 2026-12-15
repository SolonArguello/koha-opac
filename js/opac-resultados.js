/* Resultados de búsqueda más directos (Ley de Hick: menos texto que leer por resultado).
   1. Disponibilidad: con una sola sede, el nombre de la biblioteca en cada resultado sobra.
      "Ítems disponibles para préstamo: Biblioteca … Solón Argüello (1) [Signatura topográfica: X]"
      → "Disponible · Signatura: X" (y "· 3 ejemplares" si hay más de uno).
   2. Filtros: un grupo de filtros con una sola opción no ayuda a refinar; se oculta.
   Con la carga temprana cada resultado se simplifica mientras se lee la página (sin saltos).
   Solo cambia la presentación; los enlaces y la información de Koha siguen iguales. */
(function () {
  // Una sola sede: lo indica aplicar-en-koha.pl; sin ese dato se deduce al terminar de leer la página
  function unaSede() {
    if (window.SolonOPAC && SolonOPAC.unaSede) return true;
    if (document.readyState === "loading") return false;
    var sedes = new Set();
    document.querySelectorAll(".ItemSummary .ItemBranch").forEach(function (b) { sedes.add(b.textContent.trim()); });
    return sedes.size === 1;
  }

  function simplificar(bloque) {
    if (bloque.classList.contains("disponibilidad-simple")) return;
    // Solo cuando el bloque ya se leyó completo (si no, el "(1)" o la signatura aún no existen)
    var completo = bloque.querySelector(".CallNumber") || bloque.nextSibling || document.readyState !== "loading";
    if (!completo) return;
    var etiqueta = bloque.querySelector(".AvailabilityLabel strong");
    if (etiqueta) {
      var t = etiqueta.textContent;
      if (/disponibles para préstamo/i.test(t)) etiqueta.textContent = "Disponible";
      else if (/no hay ítems disponibles/i.test(t)) etiqueta.textContent = "No disponible";
    }
    bloque.querySelectorAll(".ItemSummary .ItemBranch").forEach(function (sede) {
      var cuenta = sede.nextSibling; // " (N)": número de ejemplares
      var n = cuenta && cuenta.nodeType === 3 ? (cuenta.nodeValue.match(/\((\d+)\)/) || [])[1] : null;
      if (cuenta && n) cuenta.nodeValue = cuenta.nodeValue.replace(/\s*\(\d+\)/, Number(n) > 1 ? " · " + n + " ejemplares" : "");
      sede.remove();
    });
    bloque.querySelectorAll(".LabelCallNumber").forEach(function (l) { l.textContent = "Signatura: "; });
    bloque.classList.add("disponibilidad-simple");
  }

  function disponibilidad() {
    if (!unaSede()) return;
    document.querySelectorAll(".results_summary.availability").forEach(simplificar);
  }

  function filtrosDeUnaOpcion() {
    document.querySelectorAll("#search-facets > ul > li").forEach(function (grupo) {
      if (grupo.id === "availability_facet") return; // "Limitar a disponibles" siempre es útil
      var opciones = grupo.querySelectorAll(".facet-label, .facet-collapse li");
      if (opciones.length === 1) grupo.hidden = true;
    });
  }

  // Mientras se lee la página: cada resultado nuevo se simplifica en cuanto está completo
  if (document.readyState === "loading" && window.SolonOPAC && SolonOPAC.unaSede) {
    var obs = new MutationObserver(disponibilidad);
    obs.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", function () { obs.disconnect(); });
  }
  function final() { disponibilidad(); filtrosDeUnaOpcion(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", final);
  else final();
})();
