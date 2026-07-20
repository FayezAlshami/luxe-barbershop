<?php

namespace App\Console\Commands;

use App\Models\AdminUser;
use App\WebSocket\AppointmentWebSocketServer;
use Illuminate\Console\Command;

class WsServeCommand extends Command
{
    protected $signature = 'ws:serve';

    protected $description = 'Start WebSocket server for admin appointment notifications';

    public function handle(): int
    {
        $this->info('Starting WebSocket server...');
        $server = new AppointmentWebSocketServer;
        $server->run();

        return self::SUCCESS;
    }
}
