<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('branch_closed_days', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('branch_id');
            $table->date('closed_date');
            $table->string('label', 128)->default('');
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('branch_id')->references('id')->on('branches')->restrictOnDelete();
            $table->unique(['branch_id', 'closed_date']);
            $table->index('closed_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('branch_closed_days');
    }
};
