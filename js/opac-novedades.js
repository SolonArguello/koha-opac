/* Novedades de la portada: lee el reporte público de Koha (svc/report) con los últimos títulos
   y los muestra como tarjetas de texto (título y autor). Sin portadas: con ~460 mil registros la
   mayoría no tiene portada y cada una sería una petición a un servicio externo.
   El contenedor está en el bloque OpacMainUserBlock: <ul id="novedades-lista" data-reporte="ID">,
   con tarjetas de carga del mismo alto que se reemplazan al llegar los datos (sin saltos). */
(function () {
  function iniciar() {
    var lista = document.getElementById("novedades-lista");
    if (!lista) return;
    var bloque = lista.closest(".bloque");
    fetch("/cgi-bin/koha/svc/report?id=" + encodeURIComponent(lista.getAttribute("data-reporte")) + "&annotated=1")
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (filas) {
        if (!filas.length) { bloque.hidden = true; return; }
        lista.innerHTML = "";
        filas.forEach(function (f) { lista.appendChild(tarjeta(f)); });
      })
      .catch(function () { bloque.hidden = true; });
  }

  // Koha guarda el título con la puntuación ISBD al final ("Aura /"); se quita para mostrarlo
  function limpiar(texto) {
    return String(texto || "").split(" ; ")[0].replace(/[\s\/:;.,=]+$/, "");
  }

  function tarjeta(f) {
    var li = document.createElement("li");
    var a = document.createElement("a");
    a.className = "novedad";
    a.href = "/cgi-bin/koha/opac-detail.pl?biblionumber=" + encodeURIComponent(f.biblionumber);

    var icono = document.createElement("span");
    icono.className = "novedad__icono";
    icono.setAttribute("aria-hidden", "true");
    icono.innerHTML = '<i class="fa fa-book"></i>';

    var texto = document.createElement("span");
    texto.className = "novedad__texto";
    var titulo = document.createElement("span");
    titulo.className = "novedad__titulo";
    titulo.textContent = limpiar(f.title);
    texto.appendChild(titulo);
    if (f.author) {
      var autor = document.createElement("span");
      autor.className = "novedad__autor";
      autor.textContent = limpiar(f.author);
      texto.appendChild(autor);
    }
    a.appendChild(icono);
    a.appendChild(texto);
    li.appendChild(a);
    return li;
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
