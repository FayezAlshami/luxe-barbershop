<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('review_images', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('filename', 255)->unique();
            $table->string('reviewer_name', 200)->default('');
            $table->integer('sort_order')->default(0);
            $table->string('display_mode', 20)->default('portrait');
            $table->timestampTz('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('review_images');
    }
};
