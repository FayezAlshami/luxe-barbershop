<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Branch extends Model
{
    public $incrementing = false;

    public $timestamps = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'tenant_id', 'slug', 'name', 'address', 'city', 'map_url',
        'hero_image_path', 'phone_1', 'phone_1_type', 'phone_2', 'phone_2_type',
        'whatsapp_slot', 'footer_primary_slot', 'is_booking_enabled', 'is_active',
        'sort_order', 'created_at',
    ];

    protected function casts(): array
    {
        return [
            'is_booking_enabled' => 'boolean',
            'is_active' => 'boolean',
            'created_at' => 'datetime',
        ];
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    public function operatingHours(): HasMany
    {
        return $this->hasMany(BranchOperatingHour::class);
    }

    public function closedDays(): HasMany
    {
        return $this->hasMany(BranchClosedDay::class);
    }

    public function socialAccounts(): HasMany
    {
        return $this->hasMany(SocialAccount::class);
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }
}
