<?php

namespace App\Support;

use App\Models\Appointment;
use Carbon\Carbon;

class AppointmentPresenter
{
    public static function toArray(Appointment $apt): array
    {
        if (! $apt->relationLoaded('appointmentServices')) {
            $apt->load('appointmentServices');
        }

        $services = $apt->appointmentServices
            ->map(fn ($row) => [
                'id' => $row->service_id,
                'name' => $row->name,
                'price' => (float) $row->price,
                'duration' => $row->duration,
            ])
            ->values()
            ->all();

        $primary = $apt->appointmentServices->first();
        $startsAt = $apt->starts_at ? Carbon::parse($apt->starts_at) : null;

        return [
            'id' => $apt->id,
            'service_id' => $primary?->service_id,
            'service_name' => $primary?->name ?? '',
            'services' => $services,
            'booking_date' => $startsAt?->toDateString(),
            'time_slot' => $startsAt?->format('H:i'),
            'confirmation_code' => $apt->confirmation_code,
            'source' => $apt->source,
            'status' => $apt->status,
            'created_at' => $apt->created_at?->toIso8601String(),
        ];
    }
}
