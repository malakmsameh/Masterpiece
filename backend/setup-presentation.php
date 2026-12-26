<?php

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

require __DIR__.'/vendor/autoload.php';
$app = require __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();

$database = $argv[1] ?? '';
$password = getenv('TABKHA_DEMO_PASSWORD');
$refreshMedia = ($argv[2] ?? '') === '--refresh-media';
$source = config('database.connections.mysql');
if (! $app->environment('local') || $app->configurationIsCached() ||
    ! preg_match('/\Atabkha_demo_[a-z0-9]{1,32}\z/', $database) ||
    (! $refreshMedia && (! $password || strlen($password) < 12)) ||
    config('database.default') !== 'mysql' || DB::connection()->getDatabaseName() === $database ||
    $source['host'] !== '127.0.0.1' || ! empty($source['url']) || ! empty($source['unix_socket'])) {
    fwrite(STDERR, "Use uncached local MySQL settings and supply a new tabkha_demo_* name and TABKHA_DEMO_PASSWORD.\n");
    exit(1);
}

$resetPassword = ($argv[2] ?? '') === '--set-password';
if (! $resetPassword && ! $refreshMedia) {
    // CREATE without IF NOT EXISTS makes this refuse any pre-existing database.
    try {
        DB::statement("CREATE DATABASE `{$database}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    } catch (Throwable) {
        fwrite(STDERR, "MySQL could not create a fresh demo database. Verify access and use an unused name.\n");
        exit(1);
    }
}

config(['database.connections.mysql.database' => $database]);
DB::purge('mysql');
if (DB::selectOne('SELECT DATABASE() AS name')->name !== $database) {
    throw new RuntimeException('Unexpected database selected. Setup halted.');
}

if ($refreshMedia) {
    \Database\Seeders\PresentationSeeder::refreshMedia();
    echo "Presentation media updated.\n";
    exit;
}

if ($resetPassword) {
    DB::transaction(function () use ($password) {
        $user = \App\Models\User::where('email', 'cook@tabkha.test')->firstOrFail();
        $admin = \App\Models\Admin::where('email', 'admin@tabkha.test')->firstOrFail();
        $user->update(['password' => $password]);
        $admin->update(['password' => $password]);
    });
    echo "Demo account passwords updated.\n";
    exit;
}

foreach (['migrate' => ['--database' => 'mysql'], 'db:seed' => ['--class' => 'PresentationSeeder']] as $command => $options) {
    $status = $kernel->call($command, $options);
    echo $kernel->output();
    if ($status !== 0) {
        exit($status);
    }
}

if (DB::table('recipes')->where('status', 'published')->count() !== 20) {
    fwrite(STDERR, "Presentation seeding did not complete. Inspect the error and retry with an unused database name.\n");
    exit(1);
}

echo "Ready: {$database}\n";
