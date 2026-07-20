<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ReviewImage extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'id', 'filename', 'reviewer_name', 'sort_order', 'display_mode', 'created_at',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }
}
