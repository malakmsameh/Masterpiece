<?php

// Run only with PHP's loopback development server and the isolated demo DB.
if (PHP_SAPI !== 'cli-server' || ! preg_match('/\Atabkha_demo_[a-z0-9]{1,32}\z/', getenv('DB_DATABASE') ?: '')) {
    http_response_code(503);
    exit('An isolated demo database is required.');
}

$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');
$frontend = realpath(__DIR__.'/../frontend');
$file = realpath($frontend.($path === '/' ? '/index.html' : $path));
$prefix = $frontend.DIRECTORY_SEPARATOR;

if ($file && str_starts_with($file, $prefix) && is_file($file)) {
    if (pathinfo($file, PATHINFO_EXTENSION) === 'html') {
        header('Content-Type: text/html; charset=UTF-8');
        echo str_replace('</head>', '<script>window.SAHTEIN_API_URL=location.origin+"/api";</script></head>', file_get_contents($file));
        return;
    }

    $assetTypes = ['css', 'js', 'svg', 'png', 'jpg', 'jpeg', 'webp', 'ico', 'woff', 'woff2', 'json'];
    $relative = str_replace(DIRECTORY_SEPARATOR, '/', substr($file, strlen($prefix)));
    if (preg_match('#\A(?:css|javascript|assets|images)/#', $relative) && in_array(pathinfo($file, PATHINFO_EXTENSION), $assetTypes, true)) {
        return false;
    }
}

if (preg_match('#\A/images/recipes/[a-z0-9-]+\.jpg\z#', $path) && is_file(__DIR__.'/public'.$path)) {
    header('Content-Type: image/jpeg');
    readfile(__DIR__.'/public'.$path);
    return;
}

if ($path === '/api' || str_starts_with($path, '/api/')) {
    if (is_file(__DIR__.'/bootstrap/cache/config.php')) {
        http_response_code(503);
        exit('Demo server requires uncached configuration.');
    }
    putenv('DB_CONNECTION=mysql');
    putenv('DB_URL=');
    require __DIR__.'/public/index.php';
    return;
}

http_response_code(404);
