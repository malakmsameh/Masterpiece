<?php

// Maps the existing HTML views to clean URLs. This file is not a web root.
final class TabkhaFrontend
{
    public static function path(): string
    {
        return rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
    }

    // null = unmatched, false = delegate a verified static asset to PHP, true = response sent.
    public static function serve(string $path, bool $sameOriginApi): ?bool
    {
        $root = realpath(__DIR__.'/../frontend');
        if ($root === false || str_contains($path, "\0") || str_contains($path, '\\')) {
            return null;
        }
        $routes = ['/' => 'index.html'];
        foreach (glob($root.'/pages/*.html') ?: [] as $file) {
            $name = basename($file, '.html');
            if (! preg_match('/\A[a-z0-9]+(?:-[a-z0-9]+)*\z/', $name)) {
                continue;
            }
            $route = str_starts_with($name, 'admin-') ? '/admin/'.substr($name, 6) : '/'.$name;
            $routes[$route] = 'pages/'.$name.'.html';
        }

        $canonical = rtrim($path, '/') ?: '/';
        if ($canonical === '/admin') {
            $canonical = '/admin/dashboard';
        }
        if (!isset($routes[$canonical]) && preg_match('#\A/(?:(?:pages|admin)/)?([a-z0-9-]+\.html)\z#', $canonical, $m)) {
            $file = $m[1] === 'index.html' ? 'index.html' : 'pages/'.$m[1];
            $canonical = array_search($file, $routes, true) ?: ($file === 'index.html' ? '/' : '');
        }
        if (isset($routes[$canonical])) {
            if ($path !== $canonical) {
                $query = $_SERVER['QUERY_STRING'] ?? '';
                $query = str_replace(["\r", "\n"], '', $query);
                header('Location: '.$canonical.($query !== '' ? '?'.$query : ''), true, 302);
                return true;
            }
            $file = self::contained($root, '/'.$routes[$canonical]);
            if (!$file || ($html = file_get_contents($file)) === false) {
                return null;
            }
            $data = json_encode(['file' => '/'.$routes[$canonical], 'routes' => $routes, 'sameOriginApi' => $sameOriginApi],
                JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR);
            $bootstrap = '<script type="application/json" id="tabkha-routes">'.$data.'</script>'
                .'<script src="/javascript/page-routes.js?v=1"></script>';
            header('Content-Type: text/html; charset=UTF-8');
            if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') {
                echo preg_replace('/<head>/i', '<head>'.$bootstrap, $html, 1);
            }
            return true;
        }

        if (preg_match('#\A/(?:css|javascript|assets|images)/#', $path)) {
            $file = self::contained($root, $path);
            $assetTypes = ['css', 'js', 'svg', 'png', 'jpg', 'jpeg', 'webp', 'ico', 'woff', 'woff2', 'json'];
            if ($file && in_array(strtolower(pathinfo($file, PATHINFO_EXTENSION)), $assetTypes, true)) {
                return false;
            }
        }
        return null;
    }

    private static function contained(string $root, string $path): string|false
    {
        $file = realpath($root.$path);
        return $file && str_starts_with($file, $root.DIRECTORY_SEPARATOR) && is_file($file) ? $file : false;
    }
}
