<?php
/**
 * Plugin Name: CPNnet SEO y GEO
 * Description: Menú Países, títulos y descripciones, H1, redirecciones, llms.txt y otras mejoras. No modifica la base de datos: al desactivarlo todo vuelve a como estaba.
 * Version: 1.0.0
 * Requires PHP: 7.4
 */

if (!defined('ABSPATH')) exit;

function cpnnet_seo_datos() {
    static $d = null;
    if ($d === null) $d = require __DIR__ . '/datos.php';
    return $d;
}

/** Ruta pedida, relativa a la raíz del sitio. */
function cpnnet_seo_ruta() {
    $ruta = (string) parse_url(isset($_SERVER['REQUEST_URI']) ? $_SERVER['REQUEST_URI'] : '/', PHP_URL_PATH);
    $base = rtrim((string) parse_url(home_url('/'), PHP_URL_PATH), '/');
    if ($base !== '' && strpos($ruta, $base . '/') === 0) $ruta = substr($ruta, strlen($base));
    return $ruta;
}

// llms.txt y redirecciones 301.
add_action('init', function () {
    if (cpnnet_seo_ruta() !== '/llms.txt') return;
    status_header(200);
    header('Content-Type: text/plain; charset=utf-8');
    readfile(__DIR__ . '/llms.txt');
    exit;
}, 0);

add_action('template_redirect', function () {
    if (is_preview() || isset($_GET['elementor-preview'])) return;
    $d = cpnnet_seo_datos();
    $ruta = cpnnet_seo_ruta();
    if (isset($d['redirects'][$ruta])) {
        wp_safe_redirect(home_url($d['redirects'][$ruta]), 301);
        exit;
    }
    if (is_feed() || is_robots() || is_trackback() || !isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'GET') return;
    ob_start(function ($html) use ($ruta) {
        return cpnnet_seo_transformar($html, $ruta, home_url(), plugins_url('img/', __FILE__));
    });
}, 1);

// Las páginas redirigidas y las categorías salen del sitemap de Rank Math.
add_filter('rank_math/sitemap/entry', function ($url) {
    if (!empty($url['loc'])) {
        $d = cpnnet_seo_datos();
        $ruta = str_replace(untrailingslashit(home_url()), '', $url['loc']);
        if (isset($d['redirects'][$ruta])) return false;
    }
    return $url;
});
add_filter('rank_math/sitemap/exclude_taxonomy', function ($excluir, $taxonomia) {
    return $taxonomia === 'category' ? true : $excluir;
}, 10, 2);

/** Cambia el HTML ya generado. Si algo falla, deja el original. */
function cpnnet_seo_transformar($html, $ruta, $sitio, $img) {
    if (stripos($html, '</head>') === false) return $html;
    $original = $html;
    $sitio = rtrim($sitio, '/');
    $d = cpnnet_seo_datos();
    $e = function ($t) { return htmlspecialchars($t, ENT_QUOTES, 'UTF-8'); };
    $meta_tag = function (&$html, $atributo, $nombre, $valor, $crear) use ($e) {
        $nueva = '<meta ' . $atributo . '="' . $nombre . '" content="' . $e($valor) . '" />';
        $patron = '~<meta ' . $atributo . '="' . preg_quote($nombre, '~') . '" content="[^"]*"\s*/?>~i';
        $html = preg_replace_callback($patron, function () use ($nueva) { return $nueva; }, $html, 1, $n);
        if (!$n && $crear) $html = preg_replace_callback('~</head>~i', function () use ($nueva) { return $nueva . "\n</head>"; }, $html, 1);
    };

    // 1. Título y descripción.
    if (isset($d['meta'][$ruta])) {
        list($titulo, $desc) = $d['meta'][$ruta];
        $html = preg_replace_callback('~<title>.*?</title>~is', function () use ($e, $titulo) { return '<title>' . $e($titulo) . '</title>'; }, $html, 1);
        $meta_tag($html, 'name', 'description', $desc, true);
        $meta_tag($html, 'property', 'og:title', $titulo, false);
        $meta_tag($html, 'property', 'og:description', $desc, true);
        $meta_tag($html, 'name', 'twitter:title', $titulo, false);
        $meta_tag($html, 'name', 'twitter:description', $desc, true);
    }

    // 2. Un H1 en las páginas que no tienen: el primer H2 del contenido pasa a H1.
    $sin_h1 = array('/', '/servicios-cpnnet-security/', '/webinars/', '/eventos/', '/nuestra-empresa/');
    if (in_array($ruta, $sin_h1, true) && !preg_match('~<h1[\s>]~i', $html)) {
        $html = preg_replace('~<h2(\s[^>]*elementor-heading-title[^>]*|\s[^>]*)?>(.*?)</h2>~is', '<h1$1>$2</h1>', $html, 1);
    }

    // 3. Menú "Países", antes de "Marcas".
    if (strpos($html, 'menu-item-paises') === false) {
        $menu = '<li class="menu-item menu-item-type-custom menu-item-has-children menu-item-paises"><a href="#">Países</a>' . "\n" . '<ul class="sub-menu">';
        foreach (array('chile' => 'Chile', 'peru' => 'Perú', 'colombia' => 'Colombia') as $slug => $nombre) {
            $menu .= '<li class="menu-item menu-item-type-custom"><a href="' . $e($sitio . '/' . $slug . '/') . '">' . $nombre . '</a></li>';
        }
        $menu .= "</ul>\n</li>\n";
        $html = preg_replace_callback('~<li\b[^>]*>\s*<a\b[^>]*>\s*Marcas\s*</a>~u', function ($m) use ($menu) { return $menu . $m[0]; }, $html);
        if ($html === null) return $original;
    }

    // 4. Categorías fuera del índice.
    if (strpos($ruta, '/category/') === 0 || $ruta === '/2019/11/21/primer-ejemplo-de-noticia/') {
        $meta_tag($html, 'name', 'robots', 'follow, noindex', true);
    }

    // 5. LinkedIn público, idioma y autor oculto en las etiquetas sociales.
    $html = str_replace('linkedin.com/company/9319273/admin/dashboard/', 'linkedin.com/company/cpnnet/', $html);
    $meta_tag($html, 'property', 'og:locale', 'es_CL', false);
    $html = preg_replace('~<meta name="twitter:(label1|data1)" content="[^"]*"\s*/?>\s*~i', '', $html);

    // 6. Imágenes livianas.
    foreach (array('08/IMG-HOME-MINI.png', '07/cpnnet-servicios.jpg', '07/cpnnet-ciberseguridad.jpg', '07/cpnnet-capacitaciones.jpg') as $f) {
        $nueva = $img . pathinfo($f, PATHINFO_FILENAME) . '.webp';
        $vieja = preg_replace('~^https?:~', '', $sitio) . '/wp-content/uploads/2026/' . $f;
        $sin_protocolo = preg_replace('~^https?:~', '', $nueva);
        $html = str_replace(
            array('https:' . $vieja, str_replace('/', '\/', 'https:' . $vieja), $vieja),
            array($nueva, str_replace('/', '\/', $nueva), $sin_protocolo),
            $html
        );
    }

    // 7. Texto alternativo en logos de marcas que no lo tienen.
    $marcas = array('sonicwall' => 'SonicWall', 'sophos' => 'Sophos', 'seceon' => 'Seceon', 'teramind' => 'Teramind', 'action1' => 'Action1',
        'ironchip' => 'Ironchip', 'lastpass' => 'LastPass', 'hacknoid' => 'Hacknoid', 'algosec' => 'AlgoSec', 'goto' => 'GoTo',
        'appgate' => 'Appgate', 'ridge' => 'Ridge Security', 'veracode' => 'Veracode', 'stellar' => 'Stellar Cyber', 'safetica' => 'Safetica',
        'faronics' => 'Faronics', 'cymulate' => 'Cymulate', 'kriptos' => 'Kriptos', 'vicarius' => 'Vicarius', 'aikido' => 'Aikido', 'segura' => 'Segura');
    $html = preg_replace_callback('~<img\b[^>]*>~i', function ($m) use ($marcas, $e) {
        $tag = $m[0];
        if (preg_match('~\salt="[^"]+"~i', $tag) || !preg_match('~\ssrc="([^"]+)"~i', $tag, $src)) return $tag;
        $archivo = strtolower(basename($src[1]));
        foreach ($marcas as $clave => $nombre) {
            if (preg_match('~(^|[-_])' . $clave . '([-_.0-9]|cyber|$)~', $archivo)) {
                $tag = preg_replace('~\salt=""~i', '', $tag);
                return preg_replace('~^<img\b~i', '<img alt="' . $e($nombre) . '"', $tag);
            }
        }
        return $tag;
    }, $html);

    // 8. Datos estructurados de la empresa en la portada.
    if ($ruta === '/' && $html !== null) {
        $schema = (string) file_get_contents(__DIR__ . '/schema.html');
        $html = preg_replace_callback('~</head>~i', function () use ($schema) { return $schema . '</head>'; }, $html, 1);
    }

    return $html === null ? $original : $html;
}
