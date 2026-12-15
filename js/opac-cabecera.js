/* Cabecera con el patrón que la gente ya conoce de tiendas y bibliotecas en línea (Ley de Jakob):
   búsqueda ancha como primer elemento, "Cuenta" y "Carrito" en el extremo derecho, y los
   enlaces secundarios pequeños bajo el buscador.
   No cambia las plantillas de Koha: mueve sus propios elementos (conservan sus eventos), así que
   si este script no corre, la cabecera original de Koha sigue funcionando (mejora progresiva). */
(function () {
  function crear(etiqueta, clase) {
    var el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    return el;
  }

  function armar() {
    var header = document.getElementById("header-region");
    var busqueda = document.getElementById("opac-main-search");
    var navKoha = header && header.querySelector(":scope > .navbar");
    // La búsqueda avanzada no trae buscador superior: la barra se arma igual, sin él
    if (!header || !navKoha || document.querySelector(".barra-principal")) return;

    var barra = crear("div", "barra-principal");
    var zonaBusqueda = crear("div", "barra-principal__busqueda");
    var zonaUsuario = crear("nav", "barra-principal__usuario");
    zonaUsuario.setAttribute("aria-label", "Cuenta y carrito");

    // 1. Buscador de Koha (el mismo formulario, con su selector de índice)
    var envoltura = busqueda && busqueda.closest(".container-fluid");
    if (busqueda) zonaBusqueda.appendChild(busqueda);
    else {
      envoltura = document.getElementById("moresearches") && document.getElementById("moresearches").closest(".container-fluid");
      barra.classList.add("barra-principal--sin-busqueda");
    }
    // "Catálogo de biblioteca" → "Todo" (más corto). Algo en Koha lo restablece al cargar,
    // así que se repite cuando termina la carga de la página.
    var renombrar = function () {
      var indice = document.getElementById("masthead_search");
      if (indice && indice.options[0] && indice.options[0].value === "") indice.options[0].textContent = "Todo";
    };
    renombrar();
    window.addEventListener("load", renombrar);
    var campo = busqueda && busqueda.querySelector("#translControl1, input[name='q']");
    if (campo && !campo.value) campo.setAttribute("placeholder", "Título, autor, tema o ISBN");

    // 2. Enlaces secundarios bajo el buscador: avanzada, autores y temas, listas, historial
    var enlaces = crear("ul", "barra-principal__enlaces");
    var mas = document.getElementById("moresearches");
    if (mas) {
      mas.querySelectorAll("a").forEach(function (a) {
        var href = a.getAttribute("href") || "";
        if (/opac-tags\.pl|opac-library\.pl/.test(href)) return; // sin etiquetas / una sola sede
        if (/opac-authorities-home\.pl/.test(href)) a.textContent = "Autores y temas";
        var li = crear("li");
        li.appendChild(a);
        enlaces.appendChild(li);
      });
      mas.closest(".row") ? mas.closest(".row").remove() : mas.remove();
    }
    var listas = document.getElementById("listsmenu");
    if (listas) enlaces.appendChild(listas.closest("li"));
    var historial = navKoha.querySelector(".search_history");
    if (historial) {
      historial.querySelector(".search_history_label").textContent = "Historial";
      enlaces.appendChild(historial);
    }
    zonaBusqueda.appendChild(enlaces);

    // 3. Cuenta y carrito, en ese orden, al extremo derecho
    var cuenta = document.getElementById("members");
    if (cuenta) {
      cuenta.querySelectorAll(".divider-vertical").forEach(function (d) { d.remove(); });
      var etiqueta = cuenta.querySelector(".userlabel");
      if (etiqueta) {
        var texto = etiqueta.textContent.trim();
        if (/Iniciar/.test(texto)) etiqueta.textContent = "Cuenta";
        // "Bienvenido/a, Nombre Apellido" no cabe bajo el ícono: "Hola, Nombre"
        else if (texto.indexOf(",") > -1) {
          var nombre = texto.split(",")[1].trim().split(/\s+/)[0] || "";
          etiqueta.textContent = nombre ? "Hola, " + nombre.charAt(0).toUpperCase() + nombre.slice(1) : "Cuenta";
        }
      }
      zonaUsuario.appendChild(cuenta);
    }
    var carrito = document.getElementById("cartmenulink");
    if (carrito) {
      var ulCarrito = crear("ul", "navbar-nav barra-principal__carrito");
      ulCarrito.appendChild(carrito.closest("li"));
      zonaUsuario.appendChild(ulCarrito);
      var aviso = document.getElementById("cartDetails");
      if (aviso) zonaUsuario.appendChild(aviso);
    }

    barra.appendChild(zonaBusqueda);
    barra.appendChild(zonaUsuario);
    header.appendChild(barra);
    // El contenedor donde estaba el buscador queda vacío: se quita para no dejar un hueco
    if (envoltura && !envoltura.querySelector("input, a, img, select, button")) envoltura.remove();
    // El menú de idiomas de arriba se repite en el pie: se quita el de arriba
    var idiomas = document.getElementById("header_langmenu");
    if (idiomas) idiomas.remove();
    document.documentElement.classList.add("cabecera-lista");
  }

  // Carga temprana: se arma en cuanto el navegador terminó de leer el buscador y sus enlaces
  // (la ventana de inicio de sesión viene justo después en el HTML de Koha), antes de pintar.
  if (window.SolonOPAC) SolonOPAC.cuandoExista("#loginModal, #breadcrumbs, .main", armar);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", armar);
  else armar();
})();
