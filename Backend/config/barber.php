<?php

return [
    'instance_branch_id' => env('INSTANCE_BRANCH_ID', 'maarssen'),
    'public_base_url' => rtrim(env('PUBLIC_BASE_URL', 'http://127.0.0.1:8000'), '/'),
    'cors_origins' => array_filter(array_map('trim', explode(',', env('CORS_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000')))),
    'max_bookings_per_slot' => (int) env('MAX_BOOKINGS_PER_SLOT', 3),
    'ws_port' => (int) env('WS_PORT', 8010),
    'ws_control_port' => (int) env('WS_CONTROL_PORT', 8011),
    'ws_control_secret' => env('WS_CONTROL_SECRET', 'change-me-ws-secret'),
    'branch_ids' => ['maarssen', 'dordrecht', 'breukelen'],

    /*
    |--------------------------------------------------------------------------
    | Public content cache (application + frontend revalidation)
    |--------------------------------------------------------------------------
    */
    'cache' => [
        'ttl' => [
            'services' => (int) env('CACHE_TTL_SERVICES', 86400),
            'gallery' => (int) env('CACHE_TTL_GALLERY', 86400),
            'reviews' => (int) env('CACHE_TTL_REVIEWS', 86400),
            'settings' => (int) env('CACHE_TTL_SETTINGS', 86400),
            'closed_days' => (int) env('CACHE_TTL_CLOSED_DAYS', 86400),
            'booking_availability' => (int) env('CACHE_TTL_BOOKING_AVAILABILITY', 30),
            'booking_nearest' => (int) env('CACHE_TTL_BOOKING_NEAREST', 30),
        ],
    ],

    'frontend_revalidate_url' => env('FRONTEND_REVALIDATE_URL'),
    'revalidate_secret' => env('REVALIDATE_SECRET'),
];
