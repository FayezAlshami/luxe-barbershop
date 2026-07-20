<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ClosedDay extends Model
{
    public $incrementing = false;

    public $timestamps = false;

    protected $primaryKey = 'closed_date';

    protected $keyType = 'string';

    protected $fillable = ['closed_date', 'label', 'created_at'];

    protected function casts(): array
    {
        return [
            'closed_date' => 'date',
            'created_at' => 'datetime',
        ];
    }
}
