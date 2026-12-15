#!/bin/bash
# Instala el diseño del OPAC en Koha. Ejecutar como root dentro de Ubuntu:
#   sudo ./instalar.sh [instancia]          (instancia por defecto: biblioteca)
#
# Siempre:
#   1. Copia fuentes (Noto Sans), logos y favicon a la carpeta pública del OPAC (/solon/...).
#   2. Carga CSS, JavaScript y bloques HTML con aplicar-en-koha.pl.
#   3. Limpia la caché de Koha (memcached) y reinicia Plack para que no muestre la versión anterior.
set -euo pipefail

INSTANCIA=biblioteca
for arg in "$@"; do
  case "$arg" in
    -h|--help) sed -n '2,8p' "$0"; exit 0 ;;
    -*) echo "Opción desconocida: $arg" >&2; exit 1 ;;
    *) INSTANCIA="$arg" ;;
  esac
done
ORIGEN="$(cd "$(dirname "$0")" && pwd)"
DESTINO=/usr/share/koha/opac/htdocs/solon

install -d -m 755 "$DESTINO/fuentes" "$DESTINO/marca" "$DESTINO/js"
install -m 644 "$ORIGEN"/fuentes/*.woff2 "$DESTINO/fuentes/"
install -m 644 "$ORIGEN"/marca/web/*.png "$DESTINO/marca/"
# Un solo archivo de JavaScript, en el orden de js/orden.txt (lo carga el bloque de cabecera)
: > "$DESTINO/js/opac.js"
while read -r modulo; do
  modulo="${modulo%$'\r'}"; [ -n "$modulo" ] || continue
  sed 's/\r$//' "$ORIGEN/js/$modulo" >> "$DESTINO/js/opac.js"; echo >> "$DESTINO/js/opac.js"
done < "$ORIGEN/js/orden.txt"
chmod 644 "$DESTINO/js/opac.js"

# koha-shell corre como el usuario de la instancia: necesita poder leer el proyecto
TMP="$(mktemp -d)"
cp -r "$ORIGEN/css" "$ORIGEN/html" "$ORIGEN/js" "$ORIGEN/marca" "$ORIGEN/aplicar-en-koha.pl" "$TMP/"
sed -i 's/\r$//' "$TMP/aplicar-en-koha.pl"
chmod -R a+rX "$TMP"
koha-shell "$INSTANCIA" -c "perl $TMP/aplicar-en-koha.pl"

rm -rf "$TMP"

# Koha guarda preferencias y reportes en memcached: sin limpiarlo se ven valores viejos
service memcached restart >/dev/null 2>&1 || systemctl restart memcached >/dev/null 2>&1 || true
koha-plack --restart "$INSTANCIA"
echo "Diseño instalado en la instancia $INSTANCIA."
