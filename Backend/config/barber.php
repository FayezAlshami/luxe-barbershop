<?php

return [
    'instance_branch_id' => env('INSTANCE_BRANCH_ID', 'maarssen'),
    'public_base_url' => rtrim(env('PUBLIC_BASE_URL', 'http://127.0.0.1:8000'), '/'),
    'cors_origins' => array_filter(array_map('trim', explode(',', env('CORS_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000')))),
    'max_bookings_per_slot' => (int) env('MAX_BOOKINGS_PER_SLOT', 3),
    'translation_provider' => env('TRANSLATION_PROVIDER', 'free'),
    'google_cloud_project_id' => env('GOOGLE_CLOUD_PROJECT_ID', ''),
    'google_application_credentials' => env('GOOGLE_APPLICATION_CREDENTIALS', ''),
    'ws_port' => (int) env('WS_PORT', 8010),
    'ws_control_port' => (int) env('WS_CONTROL_PORT', 8011),
    'ws_control_secret' => env('WS_CONTROL_SECRET', 'change-me-ws-secret'),
    'branch_ids' => ['maarssen', 'dordrecht', 'breukelen'],
    'locales' => ['en', 'ar', 'fr', 'nl', 'tr'],
];
