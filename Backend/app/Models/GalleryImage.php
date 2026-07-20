<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GalleryImage extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'id', 'filename', 'alt', 'width', 'height', 'category', 'sort_order', 'object_fit', 'created_at',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }
}
