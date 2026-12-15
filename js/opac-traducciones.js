/* Textos que la traducción es-ES de Koha 26.05 deja en inglés.
   Se carga en la preferencia OPACUserJS (Koha la ejecuta con jQuery disponible). */
(function () {
  if ((document.documentElement.lang || "").indexOf("es") !== 0) return;

  var marcadores = {
    "Search the catalog": "Título, autor, tema o ISBN",
    "Search the catalog by title": "Buscar por título",
    "Search the catalog by author": "Buscar por autor",
    "Search the catalog by subject": "Buscar por tema",
    "Search the catalog by ISBN": "Buscar por ISBN",
    "Search the catalog by ISSN": "Buscar por ISSN",
    "Search the catalog by series": "Buscar por serie",
    "Search the catalog by call number": "Buscar por signatura topográfica",
    "Search by keyword": "Buscar por palabra clave",
    "Search by subject": "Buscar por tema",
    "Search by title": "Buscar por título",
    "Search by author": "Buscar por autor",
    "Search by ISBN": "Buscar por ISBN",
    "Search by ISSN": "Buscar por ISSN",
    "Search by series": "Buscar por serie",
    "Search by call number": "Buscar por signatura topográfica",
    "Search by publisher": "Buscar por editorial"
  };
  var etiquetas = {
    "Card number:": "Número de tarjeta:",
    "Publication date range:": "Rango de fechas de publicación:",
    "Language:": "Idioma:",
    "Sort results by:": "Ordenar resultados por:"
  };

  function traducir() {
    document.querySelectorAll("option[data-placeholder]").forEach(function (o) {
      var t = marcadores[o.getAttribute("data-placeholder")];
      if (t) o.setAttribute("data-placeholder", t);
    });
    document.querySelectorAll("input[placeholder]").forEach(function (i) {
      var t = marcadores[i.getAttribute("placeholder")];
      if (t) i.setAttribute("placeholder", t);
    });
    document.querySelectorAll("label").forEach(function (l) {
      var t = etiquetas[l.textContent.trim()];
      if (t) l.textContent = t;
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", traducir);
  else traducir();
})();

/* Sin posesivos: la traducción es-ES de Koha antepone "Su/Sus" a casi todo ("Su resumen",
   "Sus cargos", "Agregar a su carrito"). En etiquetas de menú y títulos sobra: se usan sustantivos
   neutros; en frases, forma impersonal. Incluye títulos de pestaña (Koha los deja en inglés)
   y textos que Koha cambia después de cargar (avisos del carrito, contadores). */
(function () {
  if ((document.documentElement.lang || "").indexOf("es") !== 0) return;

  // Texto completo del nodo → reemplazo
  var exactos = {
    "Su resumen": "Resumen",
    "Su cuenta": "Resumen de la cuenta",
    "Sus cargos": "Cargos",
    "Sus detalles personales": "Datos personales",
    "Su mensajería": "Mensajería",
    "Sus preferencias de mensajes": "Preferencias de mensajes",
    "Su historial de búsqueda": "Historial de búsqueda",
    "Su historial de préstamo": "Historial de préstamos",
    "Sus sugerencias de compra": "Sugerencias de compra",
    "Sus alertas suscritas": "Alertas suscritas",
    "Sus suscripciones": "Suscripciones",
    "Sus listas": "Listas personales",
    "Su carrito": "Carrito",
    "Su carrito está vacío.": "El carrito está vacío.",
    "Cambie su contraseña": "Cambiar contraseña",
    "Refinar su búsqueda": "Refinar búsqueda",
    "Guardar en sus listas": "Guardar en listas",
    "Agregar a su carrito": "Agregar al carrito",
    "Ejemplares en su carrito": "Ejemplares en el carrito",
    "Agregue sus comentarios en este título.": "Agregar un comentario a este título.",
    "Haga clic aquí si usted no es": "Cerrar sesión de",
    "Su nota será mostrada al personal de la biblioteca cuando el ítem sea devuelto.":
      "La nota se mostrará al personal de la biblioteca cuando se devuelva el ítem.",
    "Su historial de búsqueda autoridades está vacío.": "El historial de búsqueda de autoridades está vacío.",
    "Su historial de búsqueda catálogo está vacío.": "El historial de búsqueda del catálogo está vacío.",
    "Usted ha hecho uso de un enlace externo a un ejemplar de catálogo que ya no está disponible.":
      "Este enlace externo lleva a un registro del catálogo que ya no está disponible.",
    "Ver su historial de búsqueda": "Ver historial de búsqueda",
    // Sin sesión iniciada
    "Ingrese para crear sus propias listas": "Inicie sesión para crear listas",
    "Sus cookies consentidas": "Cookies consentidas",
    "Ingrese a su cuenta:": "Iniciar sesión",
    "Ingrese a su cuenta": "Iniciar sesión",
    "Lo sentimos, su sesión ha expirado. Por favor ingrese nuevamente.": "La sesión expiró. Inicie sesión nuevamente.",
    "Si no posee carné de la biblioteca, pase por la administración de su biblioteca local y asóciese.":
      "Si no tiene carné, solicítelo en el módulo de atención de la biblioteca.",
    "Si todavía no tiene contraseña, pase por el mostrador de circulación la próxima vez que venga a la biblioteca. Se le proporcionará una.":
      "Si todavía no tiene contraseña, solicítela en el mostrador de circulación en la próxima visita a la biblioteca."
  };
  // Frases dentro de textos más largos (incluye los que arma Koha con JavaScript)
  var parciales = [
    [/^Su búsqueda retornó 1 resultados?\.?$/, "1 resultado"],
    [/^Su búsqueda retornó ([\d.,]+) resultados\.?$/, "$1 resultados"],
    [/\ba su carrito\b/g, "al carrito"],
    [/\bde su carrito\b/g, "del carrito"],
    [/\ben su carrito\b/g, "en el carrito"],
    [/\bSu carrito\b/g, "El carrito"],
    [/\ba sus listas\b/g, "a listas"],
    [/\ben sus listas\b/g, "en listas"],
    [/\bsu historial\b/g, "el historial"],
    [/\bSu historial\b/g, "El historial"],
    [/\bsu sesión\b/g, "la sesión"],
    [/\bSu sesión\b/g, "La sesión"],
    [/\bsus propias listas\b/g, "listas"]
  ];
  // Títulos de pestaña (Koha 26.05 los deja en inglés)
  var titulos = {
    "Your summary": "Resumen de la cuenta", "Your charges": "Cargos",
    "Update your personal details": "Datos personales", "Tags": "Etiquetas",
    "Change your password": "Cambiar contraseña", "Your search history": "Historial de búsqueda",
    "Your checkout history": "Historial de préstamos", "Your holds history": "Historial de reservas",
    "Purchase suggestions": "Sugerencias de compra", "New purchase suggestion": "Nueva sugerencia de compra",
    "Your messaging settings": "Mensajería", "Your lists": "Listas", "Add to your list": "Agregar a una lista",
    "Your cart": "Carrito", "Your privacy management": "Privacidad", "An error has occurred": "Se produjo un error",
    "Advanced search": "Búsqueda avanzada", "Authority search": "Búsqueda de autoridades",
    "Placing a hold": "Hacer reserva", "Libraries": "Bibliotecas", "Log in to your account": "Iniciar sesión"
  };
  var titulosPatron = [
    [/^Results of search for '(.*)'$/, "Resultados de «$1»"],
    [/^Details for:? (.*)$/, "$1"], [/^ISBD view for:? (.*)$/, "Vista ISBD: $1"],
    [/^MARC view for:? (.*)$/, "Vista MARC: $1"], [/^Images for:? (.*)$/, "Imágenes de $1"]
  ];

  function limpiar(texto) {
    var t = texto.replace(/\s+/g, " ").trim();
    if (!t) return null;
    if (exactos[t]) return texto.replace(t, exactos[t]);
    // Los patrones se aplican al texto sin espacios de los extremos (Koha suele rodearlo de saltos de línea)
    var nuevo = t;
    parciales.forEach(function (p) { nuevo = nuevo.replace(p[0], p[1]); });
    return nuevo !== t ? texto.replace(t, nuevo) : null;
  }

  function recorrer(raiz) {
    if (!raiz || raiz.nodeType === 3) { if (raiz) cambiarNodo(raiz); return; }
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return /SCRIPT|STYLE|TEXTAREA/.test(n.parentNode.nodeName) ? 2 : 1; }
    });
    var n;
    while ((n = w.nextNode())) cambiarNodo(n);
    if (raiz.querySelectorAll) {
      raiz.querySelectorAll("[title], [aria-label], [placeholder]").forEach(function (el) {
        ["title", "aria-label", "placeholder"].forEach(function (a) {
          var v = el.getAttribute(a);
          var r = v && limpiar(v);
          if (r) el.setAttribute(a, r);
        });
      });
    }
  }
  function cambiarNodo(n) {
    if (!n.parentNode || /SCRIPT|STYLE|TEXTAREA/.test(n.parentNode.nodeName)) return;
    var r = limpiar(n.nodeValue);
    if (r !== null && r !== n.nodeValue) n.nodeValue = r;
  }

  var tituloHecho = false;
  function tituloPestana() {
    // Una sola vez: el título ya traducido no lleva el sufijo " catalog" de Koha
    if (tituloHecho || !/ catalog$/.test(document.title)) return;
    tituloHecho = true;
    var partes = document.title.split(" › ");
    var sitio = partes.pop().replace(/ catalog$/, "");
    var pagina = partes.map(function (p) {
      p = p.trim();
      if (titulos[p]) return titulos[p];
      for (var i = 0; i < titulosPatron.length; i++) if (titulosPatron[i][0].test(p)) return p.replace(titulosPatron[i][0], titulosPatron[i][1]);
      return p;
    }).filter(function (p) { return p && p !== sitio; });
    // "Resumen de la cuenta › Biblioteca … Solón Argüello" · inicio: "Catálogo · Biblioteca … Solón Argüello"
    var nuevo = (pagina.length ? pagina.join(" › ") : "Catálogo") + (pagina.length ? " › " : " · ") + sitio;
    if (nuevo !== document.title) document.title = nuevo;
  }

  // Se vigila el documento desde que carga este archivo: con la carga temprana (opac-temprano.js)
  // cada texto se corrige mientras el navegador lee la página, antes de pintarlo; después siguen
  // vigilados los textos que Koha cambia (carrito, contadores, ventanas). Se procesa dentro del
  // propio aviso del observador (sin setTimeout ni requestAnimationFrame) para llegar antes de pintar.
  new MutationObserver(function (cambios) {
    cambios.forEach(function (c) {
      if (c.type === "characterData") cambiarNodo(c.target);
      else c.addedNodes.forEach(recorrer);
    });
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  tituloPestana();
  function repaso() { recorrer(document.body); tituloPestana(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", repaso);
  else repaso();
})();
