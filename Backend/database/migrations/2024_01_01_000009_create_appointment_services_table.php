<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('appointment_services', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('appointment_id');
            $table->uuid('service_id')->nullable();
            $table->string('name', 512);
            $table->decimal('price', 10, 2);
            $table->unsignedInteger('duration');
            $table->unsignedInteger('sort_order')->default(0);

            $table->foreign('appointment_id')->references('id')->on('appointments')->restrictOnDelete();
            $table->foreign('service_id')->references('id')->on('services')->nullOnDelete();
            $table->index(['appointment_id', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('appointment_services');
    }
};
