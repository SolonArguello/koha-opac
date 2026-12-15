/* Correcciones de accesibilidad sobre el marcado de Koha 26.05 que detecta axe-core
   (WCAG 2.1 A/AA). Solo ajusta atributos; no cambia el aspecto. */
(function () {
  function corregir() {
    // Filtros de búsqueda: <a aria-expanded> sin rol → son botones que despliegan
    document.querySelectorAll("#search-facets .facet-toggle, #search-facets .menu-collapse-toggle").forEach(function (a) {
      if (!a.getAttribute("role")) a.setAttribute("role", "button");
    });

    // Separadores <li role="presentation"> dentro de listas: se ocultan sin romper la lista
    document.querySelectorAll("ul > li.divider-vertical[role='presentation']").forEach(function (li) {
      li.removeAttribute("role");
      li.setAttribute("aria-hidden", "true");
    });

    // Teclas de acceso repetidas (búsqueda avanzada tiene dos botones con la misma)
    var vistas = {};
    document.querySelectorAll("[accesskey]").forEach(function (el) {
      var k = el.getAttribute("accesskey").toLowerCase();
      if (vistas[k]) el.removeAttribute("accesskey");
      vistas[k] = true;
    });

    // En celular Koha oculta la etiqueta del selector y el texto de "Provisto por Koha":
    // se les da nombre accesible directo para que no dependa del ancho de pantalla
    var selector = document.getElementById("masthead_search");
    if (selector) selector.setAttribute("aria-label", "Buscar en el catálogo por");
    var koha = document.getElementById("koha_url");
    if (koha && !koha.getAttribute("aria-label")) koha.setAttribute("aria-label", "Provisto por Koha");
    // SVG decorativos dentro de enlaces o botones que ya tienen nombre
    document.querySelectorAll("a svg:not([aria-hidden]), button svg:not([aria-hidden])").forEach(function (svg) {
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
    });

    // Etiqueta en el nombre (WCAG 2.5.3): el botón dice "Cuenta"; el nombre accesible
    // debe empezar con el texto visible para quien usa control por voz
    var acceso = document.querySelector(".loginModal-trigger");
    if (acceso) {
      var visible = (acceso.querySelector(".userlabel") || acceso).textContent.trim();
      if (visible) acceso.setAttribute("aria-label", visible + ": iniciar sesión");
    }

    // Al cerrar la ventana de inicio de sesión el foco regresa al botón que la abrió
    var ventana = document.getElementById("loginModal");
    if (ventana && acceso) {
      ventana.addEventListener("hidden.bs.modal", function () { acceso.focus(); });
    }

    // Encabezado vacío de la columna de control en tablas adaptables (DataTables)
    document.querySelectorAll("th.dtr-control-col").forEach(function (th) {
      if (!th.textContent.trim()) th.innerHTML = '<span class="visualmente-oculto">Detalles</span>';
    });

    // Portada: Koha agrega un <h1> oculto "Inicio"; el título visible ya es el h1 de la página
    if (document.querySelector(".inicio-opac h1")) {
      document.querySelectorAll("h1.visually-hidden").forEach(function (h) { h.remove(); });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", corregir);
  else corregir();
})();
