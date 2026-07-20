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
            $table->string('filename', 255)->unique();
            $table->string('alt', 500)->default('');
            $table->integer('width')->default(800);
            $table->integer('height')->default(600);
            $table->string('category', 64)->default('haircut');
            $table->integer('sort_order')->default(0);
            $table->string('object_fit', 32)->default('cover');
            $table->timestampTz('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('gallery_images');
    }
};
