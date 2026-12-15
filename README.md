# OPAC de la Biblioteca Pública Central Estatal Solón Argüello

Diseño del catálogo en línea (OPAC) de **Koha 26.05** para la Biblioteca Pública Central Estatal
Solón Argüello (Tepic, Nayarit), con la identidad de la Secretaría de Cultura, el Consejo Estatal
para la Cultura y las Artes de Nayarit (CECAN), Solón Argüello y el Instituto Tecnológico de Tepic.

No modifica las plantillas de Koha: todo se carga con las herramientas que Koha ofrece para
personalizar el OPAC (preferencia `OPACUserCSS`, bloques de contenido HTML y archivos estáticos), así
que una actualización de Koha no lo borra. Si el JavaScript no carga, Koha sigue funcionando con su
aspecto original (mejora progresiva).

## Instalación

Requisitos: Koha 26.05 instalado desde paquetes Debian/Ubuntu (aquí, en WSL Ubuntu 24.04) y acceso root.

```bash
sudo ./instalar.sh                 # instancia "biblioteca"
sudo ./instalar.sh otra-instancia  # otra instancia
sudo ./instalar.sh --help
```

El instalador:

1. Copia fuentes, logos, favicon y un solo archivo de JavaScript (`js/*.js` en el orden de
   `js/orden.txt`) a `/usr/share/koha/opac/htdocs/solon/`, que el OPAC sirve en `/solon/…`.
2. Ejecuta `aplicar-en-koha.pl`: carga el CSS, publica los bloques HTML y crea el reporte público
   «Novedades OPAC».
3. Limpia la caché de Koha (memcached) y reinicia Plack.

Este repositorio contiene solo el diseño: no incluye registros bibliográficos ni configuración
de la sede; el instalador no modifica el catálogo.

## Estructura

| Ruta | Contenido |
|---|---|
| `css/opac-inicio.css` | Todo el diseño (preferencia `OPACUserCSS`). |
| `html/opac-header.html` | Cabecera: logos en orden federal → CECAN → Solón Argüello → Tec, y carga del JavaScript. |
| `html/opac-main-user-block.html` | Portada: introducción, novedades, servicios y accesos rápidos. |
| `html/opac-nav-right.html` | Columna lateral: dirección, teléfonos, correo y ayuda. |
| `html/opac-credits.html` | Pie: contacto, horario, enlaces y créditos del equipo. |
| `html/opac-library-info.html` | Página «La biblioteca»: horario, contacto y cómo llegar. |
| `js/opac-temprano.js` | Se carga al inicio de la página para transformarla mientras se lee (sin saltos). |
| `js/opac-cabecera.js` | Barra con búsqueda ancha, «Cuenta» y «Carrito» a la derecha. |
| `js/opac-traducciones.js` | Textos que Koha deja en inglés y sin posesivos («Su resumen» → «Resumen»). |
| `js/opac-resultados.js` | Disponibilidad simplificada y filtros de una sola opción ocultos. |
| `js/opac-novedades.js` | Novedades: últimos 6 títulos del reporte público, en tarjetas de texto. |
| `js/opac-accesibilidad.js` | Correcciones de accesibilidad sobre el marcado de Koha. |
| `auditoria/` | Scripts de auditoría (ver abajo). |
| `marca/`, `fuentes/` | Logos y tipografía Noto Sans. `referencias/` guarda el material original de marca. |
| `html/index.html`, `css/inicio.css` | Maqueta inicial fuera de Koha; no se instala. |

## Criterios de diseño

- **Ley de Jakob:** cabecera como la de tiendas y bibliotecas en línea (logo y búsqueda arriba,
  cuenta y carrito a la derecha).
- **Ley de Hick:** sin opciones repetidas ni vacías (un solo buscador, sin estrellas, etiquetas ni
  filtros de una sola opción).
- **Ley de Fitts:** el buscador es el objetivo más grande; botones de al menos 44 px y objetivos
  táctiles de al menos 24 px.
- **Umbral de Doherty:** las novedades se muestran en menos de un segundo.
- **Gestalt y jerarquía:** escala de espaciado de 8 px y una escala tipográfica corta.

## Auditoría

Scripts en Node 22+ con Chrome, sin dependencias (usan Chrome DevTools Protocol):

```bash
node auditoria/comprobar.mjs salida/      # axe-core (WCAG 2.2 AA), teléfono 390×844, teclado,
                                          # ventana de inicio de sesión y árbol de accesibilidad
node auditoria/rendimiento.mjs 3          # TTFB, FCP, LCP, CLS (escritorio)
MOVIL=1 node auditoria/rendimiento.mjs 5  # teléfono con 4G lenta y CPU ×4
node auditoria/evaluar.mjs opac-main.pl "document.title"
```

Variables: `OPAC_URL` (por defecto `http://localhost:8081`), `CHROME` (ruta a chrome.exe),
`ANCHO`, `MOVIL=1`, `PAGINAS` y `DEPURAR=1` (detalle de cada salto de diseño).

Resultados al 12 de noviembre de 2026:

- **axe-core:** 0 violaciones en inicio, resultados, ficha, búsqueda avanzada, cuenta y ventana de
  inicio de sesión, en escritorio y celular.
- **Rendimiento (mediana):** LCP de 0.5 a 1.0 s en escritorio y de 0.6 a 1.3 s en celular con 4G
  lenta (bueno: ≤ 2.5 s). CLS ≤ 0.06 en todas las cargas, incluida la primera visita sin caché
  (bueno: ≤ 0.1). El tiempo de respuesta del servidor en búsqueda y ficha (≈ 0.6–0.8 s en esta
  máquina) es de Koha y Zebra, no del diseño.
- **Sin recursos externos:** las portadas están desactivadas (con ~460 mil registros, la mayoría no
  tendría portada y cada resultado haría peticiones a Google u Open Library); ninguna página carga
  nada fuera del propio servidor.

No sustituye pruebas con lector de pantalla con voz, en teléfonos físicos ni con usuarios.

## Equipo

Desarrollo del catálogo: Berumen Jacobo César Otoniel · Rojas González Moisés Emmanuel ·
Quiles Ruiz Eric · Luna García Ángel Yaniv — Instituto Tecnológico de Tepic.
