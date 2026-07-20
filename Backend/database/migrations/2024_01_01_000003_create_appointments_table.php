<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('appointments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('service_id', 64)->nullable()->index();
            $table->json('service_name_json')->nullable();
            $table->json('services_snapshot_json')->nullable();
            $table->date('booking_date')->index();
            $table->string('time_slot', 8);
            $table->string('confirmation_code', 32)->unique();
            $table->string('source', 16)->default('web');
            $table->string('status', 16)->default('confirmed')->index();
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('service_id')->references('id')->on('services')->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('appointments');
    }
};
