<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(\Google\Auth\AccessToken::class, function () {
            $client = new \GuzzleHttp\Client(['connect_timeout'=>5, 'timeout'=>10, 'allow_redirects'=>false] + \App\Services\OutboundTls::options());
            return new \Google\Auth\AccessToken(\Google\Auth\HttpHandler\HttpHandlerFactory::build($client, false));
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        ResetPassword::createUrlUsing(function (object $notifiable, string $token) {
            return config('app.frontend_url')."/password-reset/$token?email={$notifiable->getEmailForPasswordReset()}";
        });
    }
}
