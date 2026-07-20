<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Service extends Model
{
    public $incrementing = false;

    public $timestamps = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'category', 'name_json', 'description_json', 'price', 'currency',
        'duration', 'image_url', 'popular', 'sort_order', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'name_json' => 'array',
            'description_json' => 'array',
            'price' => 'decimal:2',
            'popular' => 'boolean',
            'is_active' => 'boolean',
        ];
    }
}
