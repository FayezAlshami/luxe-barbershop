<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Appointment extends Model
{
    public const SOURCE_WEB = 'web';

    public const SOURCE_MANUAL = 'manual';

    public const STATUS_CONFIRMED = 'confirmed';

    public const STATUS_CANCELLED = 'cancelled';

    public $incrementing = false;

    public $timestamps = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'service_id', 'service_name_json', 'services_snapshot_json',
        'booking_date', 'time_slot', 'confirmation_code', 'source', 'status', 'created_at',
    ];

    protected function casts(): array
    {
        return [
            'service_name_json' => 'array',
            'services_snapshot_json' => 'array',
            'booking_date' => 'date',
            'created_at' => 'datetime',
        ];
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }
}
