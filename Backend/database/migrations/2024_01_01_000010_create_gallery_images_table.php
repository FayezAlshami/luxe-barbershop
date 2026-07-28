<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('gallery_images', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('tenant_id');
            $table->string('filename', 255)->unique();
            $table->string('alt', 500)->default('');
            $table->unsignedInteger('width')->default(800);
            $table->unsignedInteger('height')->default(600);
            $table->string('category', 64)->default('haircut');
            $table->unsignedInteger('sort_order')->default(0)->index();
            $table->string('object_fit', 32)->default('cover');
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('tenant_id')->references('id')->on('tenants')->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('gallery_images');
    }
};
