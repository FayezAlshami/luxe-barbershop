<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class EnglishOnlySchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_schema_has_no_multilingual_json_columns(): void
    {
        $tables = [
            'services', 'appointments', 'appointment_services', 'branches',
            'branch_operating_hours', 'branch_closed_days', 'social_accounts',
            'gallery_images', 'review_images', 'site_settings',
        ];

        foreach ($tables as $table) {
            $this->assertTrue(Schema::hasTable($table), "Missing table: {$table}");
            foreach (Schema::getColumnListing($table) as $column) {
                $this->assertFalse(
                    str_ends_with($column, '_json'),
                    "Unexpected JSON column {$table}.{$column}"
                );
            }
        }
    }
}
