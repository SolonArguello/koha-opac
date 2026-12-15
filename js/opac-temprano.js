/* Carga temprana del OPAC. instalar.sh junta todos los js/ en /solon/js/opac.js y el bloque de
   cabecera (OpacHeader) lo carga al inicio del <body>, ANTES de que el navegador lea el resto de la
   página. Así los demás módulos transforman cada parte mientras se lee y el usuario nunca ve la
   versión de Koha "saltar" a la nuestra (CLS ≈ 0). Si este archivo no carga, Koha funciona igual.
   Expone window.SolonOPAC:
     unaSede            true si el catálogo tiene una sola biblioteca pública (lo indica aplicar-en-koha.pl)
     cuandoExista(s, f) ejecuta f una vez, en cuanto aparece un elemento que coincide con el selector s
                        (o al terminar de leer la página, lo que ocurra primero) */
(function () {
  var raiz = document.documentElement;
  raiz.classList.add("cabecera-js");
  // En celular Koha desplaza la página más allá de la cabecera al cargar (body.scrollto): la persona
  // llegaba sin ver el buscador. El buscador debe ser lo primero que se ve, así que se desactiva.
  // (Este archivo se carga dentro del <body>, que ya existe en este punto.)
  if (document.body) document.body.classList.remove("scrollto");
  var script = document.currentScript;
  var pendientes = [];

  function revisar() {
    pendientes = pendientes.filter(function (p) {
      if (!document.querySelector(p.selector)) return true;
      p.fn();
      return false;
    });
    if (!pendientes.length && observador) { observador.disconnect(); observador = null; }
  }
  var observador = null;

  window.SolonOPAC = {
    unaSede: !!(script && script.getAttribute("data-una-sede") === "1"),
    cuandoExista: function (selector, fn) {
      var hecho = false;
      var una = function () { if (!hecho) { hecho = true; fn(); } };
      if (document.querySelector(selector)) return una();
      pendientes.push({ selector: selector, fn: una });
      if (!observador) {
        observador = new MutationObserver(revisar);
        observador.observe(raiz, { childList: true, subtree: true });
      }
      document.addEventListener("DOMContentLoaded", una);
    }
  };
})();
