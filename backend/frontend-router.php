<?php

// Split local development: php -S 127.0.0.1:5500 -t frontend backend/frontend-router.php
require_once __DIR__.'/frontend-routes.php';

$result = TabkhaFrontend::serve(TabkhaFrontend::path(), false);
if ($result !== null) {
    return $result;
}
http_response_code(404);
