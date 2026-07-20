<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

class AppointmentBroadcastService
{
    public function broadcastAppointmentCreated(array $payload): void
    {
        $port = config('barber.ws_control_port', 8011);
        $secret = config('barber.ws_control_secret');

        try {
            Http::timeout(1)->withHeaders(['X-WS-Secret' => $secret])
                ->post("http://127.0.0.1:{$port}/broadcast", $payload);
        } catch (\Throwable) {
            // Fire-and-forget; WS server may not be running
        }
    }
}
