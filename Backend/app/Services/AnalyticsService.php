<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Service;
use Carbon\Carbon;

class AnalyticsService
{
    private const MAX_RANGE_DAYS = 366;

    public function compute(Carbon $dateFrom, Carbon $dateTo): array
    {
        $days = $dateFrom->diffInDays($dateTo) + 1;
        if ($days > self::MAX_RANGE_DAYS) {
            abort(400, 'Date range too large');
        }

        $appointments = Appointment::whereBetween('booking_date', [
            $dateFrom->toDateString(),
            $dateTo->toDateString(),
        ])->get();

        $confirmed = $appointments->where('status', Appointment::STATUS_CONFIRMED);
        $cancelled = $appointments->where('status', Appointment::STATUS_CANCELLED);

        $totalRevenue = 0.0;
        $currency = '€';
        $serviceCounts = [];
        $daily = [];

        foreach ($confirmed as $apt) {
            $revenue = $this->appointmentRevenue($apt);
            $totalRevenue += $revenue;
            $dateKey = Carbon::parse($apt->booking_date)->toDateString();
            $daily[$dateKey] = ($daily[$dateKey] ?? ['bookings_count' => 0, 'revenue' => 0.0]);
            $daily[$dateKey]['bookings_count']++;
            $daily[$dateKey]['revenue'] += $revenue;

            foreach ($this->serviceIdsFromAppointment($apt) as $sid) {
                $serviceCounts[$sid] = ($serviceCounts[$sid] ?? 0) + 1;
            }
        }

        $series = [];
        $cursor = $dateFrom->copy();
        while ($cursor->lte($dateTo)) {
            $key = $cursor->toDateString();
            $series[] = [
                'date' => $key,
                'bookings_count' => $daily[$key]['bookings_count'] ?? 0,
                'revenue' => round($daily[$key]['revenue'] ?? 0.0, 2),
            ];
            $cursor->addDay();
        }

        $servicesPop = $this->buildServicePopularity($serviceCounts);
        $topService = $servicesPop[0] ?? null;

        return [
            'date_from' => $dateFrom->toDateString(),
            'date_to' => $dateTo->toDateString(),
            'calendar_days' => $days,
            'total_bookings' => $appointments->count(),
            'confirmed_count' => $confirmed->count(),
            'cancelled_count' => $cancelled->count(),
            'total_revenue' => round($totalRevenue, 2),
            'currency' => $currency,
            'avg_bookings_per_day' => round($confirmed->count() / max($days, 1), 2),
            'top_service' => $topService,
            'series' => $series,
            'services' => array_slice($servicesPop, 0, 12),
        ];
    }

    private function appointmentRevenue(Appointment $apt): float
    {
        $snapshot = $apt->services_snapshot_json;
        if (is_array($snapshot) && count($snapshot) > 0) {
            return array_sum(array_column($snapshot, 'price'));
        }

        if ($apt->service_id) {
            $service = Service::find($apt->service_id);

            return $service ? (float) $service->price : 0.0;
        }

        return 0.0;
    }

    private function serviceIdsFromAppointment(Appointment $apt): array
    {
        $snapshot = $apt->services_snapshot_json;
        if (is_array($snapshot) && count($snapshot) > 0) {
            return array_column($snapshot, 'id');
        }

        return $apt->service_id ? [$apt->service_id] : [];
    }

    private function buildServicePopularity(array $counts): array
    {
        arsort($counts);
        $result = [];
        foreach ($counts as $serviceId => $bookingsCount) {
            $service = Service::find($serviceId);
            $label = $this->serviceLabel($service, $serviceId);
            $result[] = [
                'service_id' => $serviceId,
                'label' => $label,
                'bookings_count' => $bookingsCount,
            ];
        }

        return $result;
    }

    private function serviceLabel(?Service $service, string $fallbackId): string
    {
        if (! $service) {
            return $fallbackId;
        }
        $names = $service->name_json ?? [];

        foreach (['en', 'tr', 'ar'] as $locale) {
            if (! empty($names[$locale])) {
                return $names[$locale];
            }
        }

        return $fallbackId;
    }
}
