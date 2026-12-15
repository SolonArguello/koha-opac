#!/usr/bin/perl
# Carga en Koha: bloque de inicio (OpacMainUserBlock), cabecera de marca (OpacHeader)
# y CSS (preferencia OPACUserCSS).
# Uso normal (como root, también copia fuentes y logos): sudo ./instalar.sh
# Solo los bloques y el CSS: koha-shell biblioteca -c "perl /ruta/aplicar-en-koha.pl"
use Modern::Perl;
use utf8;
use C4::Context;
use Koha::AdditionalContents;
use Koha::AdditionalContent;
use Koha::Reports;
use Koha::Report;
use File::Basename qw(dirname);
use Cwd qw(abs_path);
use POSIX ();
use Digest::MD5 ();
use Koha::Libraries;

my $dir = dirname( abs_path($0) );
sub slurp { open my $f, '<:encoding(UTF-8)', shift or die $!; local $/; <$f> }
my $css = slurp("$dir/css/opac-inicio.css");

# Logos y fuentes los copia instalar.sh a /usr/share/koha/opac/htdocs/solon/
# (el OPAC los sirve en /solon/...), así el navegador los guarda en caché.
sub logo_url {
    my $archivo = shift;
    -e "$dir/marca/web/$archivo" or die "No existe marca/web/$archivo";
    return "/solon/marca/$archivo";
}
my %logos = (
    LOGO_NAYARIT => logo_url('nayarit-cecan.png'),
    LOGO_SOLON   => logo_url('solon-horizontal-blanco.png'),
    LOGO_SOLON_GRIS => logo_url('solon-horizontal-gris.png'),
    LOGO_NAYARIT_BLANCO => logo_url('nayarit-cecan-blanco.png'),
    LOGO_CULTURA_FEDERAL => logo_url('cultura-federal.png'),
    LOGO_ITTEPIC => logo_url('ittepic.png'),
);

# Reporte público con los últimos títulos: lo lee js/opac-novedades.js desde /cgi-bin/koha/svc/report
# Ordena por la llave primaria (índice): con ~460 mil registros, ordenar por datecreated obligaría a
# recorrer y ordenar toda la tabla; así MySQL lee solo las últimas 6 filas del índice.
my $sql_novedades = <<'SQL';
SELECT b.biblionumber, b.title, b.author
FROM biblio b
ORDER BY b.biblionumber DESC
LIMIT 6
SQL
my $reporte = Koha::Reports->search( { report_name => 'Novedades OPAC' } )->next
  // Koha::Report->new( { report_name => 'Novedades OPAC' } );
$reporte->set( {
    savedsql => $sql_novedades, public => 1, cache_expiry => 300,
    notes    => 'Lo usa la sección Novedades de la portada del OPAC (koha-opac/js/opac-novedades.js). No borrar.',
} )->store;
# JavaScript: instalar.sh junta js/*.js (en el orden de js/orden.txt) en /solon/js/opac.js y el
# bloque de cabecera lo carga al inicio. La versión (?v=) es el MD5 del contenido: cambia sola.
my @modulos = grep { /\S/ } map { s/\s+$//r } split /\n/, slurp("$dir/js/orden.txt");
my $js = join "\n", map { slurp("$dir/js/$_") } @modulos;
utf8::encode( my $js_bytes = $js );
my $version = substr( Digest::MD5::md5_hex($js_bytes), 0, 10 );
my $una_sede = Koha::Libraries->search( { public => 1 } )->count == 1 ? 1 : 0;
my %valores = ( %logos, REPORTE_NOVEDADES => $reporte->id,
    JS_OPAC => "/solon/js/opac.js?v=$version", UNA_SEDE => $una_sede );

sub publicar {
    my ( $code, $location, $title, $archivo, $sede ) = @_;
    my $html = slurp("$dir/html/$archivo");
    $html =~ s/\{\{(\w+)\}\}/$valores{$1} \/\/ die "Falta $1"/ge;

    my $existente = Koha::AdditionalContents->search( { code => $code } )->next;
    if ($existente) {
        $existente->translated_contents->delete;
        $existente->delete;
    }
    my $bloque = Koha::AdditionalContent->new(
        {
            category => 'html_customizations',
            code     => $code,
            location => $location,
            branchcode => $sede,    # solo para bloques de una sede (OpacLibraryInfo)
            # Koha solo muestra el bloque si published_on es una fecha <= hoy
            published_on => POSIX::strftime( '%Y-%m-%d', localtime ),
        }
    )->store;
    $bloque->translated_contents(
        [ { title => $title, content => $html, lang => 'default' } ] );
    say "Bloque $location ($code): id=", $bloque->id;
}

C4::Context->set_preference( 'OPACUserCSS', $css );
# El JavaScript ya no va en OPACUserJS (Koha lo pone al final de la página, después de pintarla):
# lo carga el bloque de cabecera desde /solon/js/opac.js. Se vacía para que no se ejecute dos veces.
C4::Context->set_preference( 'OPACUserJS', '' );
publicar( 'inicio-biblioteca',   'OpacMainUserBlock', 'Inicio',   'opac-main-user-block.html' );
publicar( 'cabecera-biblioteca', 'opacheader',        'Cabecera', 'opac-header.html' );
publicar( 'lateral-biblioteca',  'OpacNavRight',      'Visítanos', 'opac-nav-right.html' );
publicar( 'pie-biblioteca',      'opaccredits',       'Pie',      'opac-credits.html' );
# Página "La biblioteca": horario, teléfonos, correo y cómo llegar (solo si existe la sede SOLON)
publicar( 'info-sede-solon', 'OpacLibraryInfo', 'Información de la sede', 'opac-library-info.html', 'SOLON' )
  if Koha::Libraries->find('SOLON');
say "Listo. CSS ", length($css), " bytes";
