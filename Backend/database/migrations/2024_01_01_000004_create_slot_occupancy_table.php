<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('slot_occupancy', function (Blueprint $table) {
            $table->date('booking_date');
            $table->string('time_slot', 8);
            $table->integer('count')->default(0);
            $table->primary(['booking_date', 'time_slot']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('slot_occupancy');
    }
};
