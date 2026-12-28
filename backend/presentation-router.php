<?php

// Run only with PHP's loopback development server and the isolated demo DB.
if (PHP_SAPI !== 'cli-server' || ! preg_match('/\Atabkha_demo_[a-z0-9]{1,32}\z/', getenv('DB_DATABASE') ?: '')) {
    http_response_code(503);
    exit('An isolated demo database is required.');
}

require_once __DIR__.'/frontend-routes.php';

$path = TabkhaFrontend::path();
$frontendResult = TabkhaFrontend::serve($path, true);
if ($frontendResult !== null) {
    return $frontendResult;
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
