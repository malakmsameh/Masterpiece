<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('test_stripe_checkouts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subscription_id')->nullable()->unique()->constrained()->nullOnDelete();
            $table->string('plan', 16);
            $table->unsignedInteger('amount');
            $table->string('stripe_session')->nullable()->unique();
            $table->string('stripe_subscription')->nullable()->unique();
            $table->string('stripe_customer')->nullable();
            $table->string('status', 24)->default('pending');
            $table->dateTime('expires_at');
            $table->timestamps();
            $table->index(['user_id','status','expires_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('test_stripe_checkouts');
    }
};
