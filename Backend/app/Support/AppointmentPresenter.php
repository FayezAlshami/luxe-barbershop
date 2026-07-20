<?php

namespace App\Support;

use App\Models\Appointment;

class AppointmentPresenter
{
    public static function toArray(Appointment $apt): array
    {
        $snapshot = $apt->services_snapshot_json ?? [];
        $services = array_map(fn ($s) => [
            'id' => $s['id'] ?? null,
            'name' => $s['name'] ?? [],
            'price' => $s['price'] ?? 0,
            'duration' => $s['duration'] ?? 0,
        ], is_array($snapshot) ? $snapshot : []);

        return [
            'id' => $apt->id,
            'service_id' => $apt->service_id,
            'service_name' => $apt->service_name_json,
            'services' => $services,
            'booking_date' => $apt->booking_date?->toDateString(),
            'time_slot' => $apt->time_slot,
            'confirmation_code' => $apt->confirmation_code,
            'source' => $apt->source,
            'status' => $apt->status,
            'created_at' => $apt->created_at?->toIso8601String(),
        ];
    }
}
