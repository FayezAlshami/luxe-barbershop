<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('branches', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('tenant_id');
            $table->string('slug', 64);
            $table->string('name', 128);
            $table->text('address');
            $table->string('city', 128);
            $table->string('map_url', 512)->default('');
            $table->string('hero_image_path', 512)->nullable();
            $table->string('phone_1', 32)->default('');
            $table->string('phone_1_type', 16)->default('mobile');
            $table->string('phone_2', 32)->default('');
            $table->string('phone_2_type', 16)->default('landline');
            $table->unsignedTinyInteger('whatsapp_slot')->default(1);
            $table->unsignedTinyInteger('footer_primary_slot')->default(1);
            $table->boolean('is_booking_enabled')->default(false)->index();
            $table->boolean('is_active')->default(true)->index();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('tenant_id')->references('id')->on('tenants')->restrictOnDelete();
            $table->unique(['tenant_id', 'slug']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('branches');
    }
};
