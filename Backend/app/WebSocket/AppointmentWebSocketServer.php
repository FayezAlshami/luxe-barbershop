<?php

namespace App\WebSocket;

use Illuminate\Support\Facades\Log;
use Laravel\Sanctum\PersonalAccessToken;
use Ratchet\RFC6455\Messaging\CloseFrameChecker;
use Ratchet\RFC6455\Messaging\Frame;
use Ratchet\RFC6455\Messaging\MessageBuffer;
use React\EventLoop\Loop;
use React\Http\HttpServer;
use React\Http\Message\Response;
use React\Socket\SocketServer;

class AppointmentWebSocketServer
{
    /** @var array<int, resource> */
    private array $clients = [];

    public function run(): void
    {
        $loop = Loop::get();
        $wsPort = config('barber.ws_port', 8010);
        $controlPort = config('barber.ws_control_port', 8011);

        $control = new HttpServer(function (\Psr\Http\Message\ServerRequestInterface $request) {
            if ($request->getMethod() === 'POST' && $request->getUri()->getPath() === '/broadcast') {
                $secret = $request->getHeaderLine('X-WS-Secret');
                if ($secret !== config('barber.ws_control_secret')) {
                    return new Response(403, [], 'Forbidden');
                }
                $body = (string) $request->getBody();
                $this->broadcast($body);

                return new Response(200, [], 'ok');
            }

            return new Response(404);
        });

        $control->listen(new SocketServer("127.0.0.1:{$controlPort}", [], $loop));

        $socket = new SocketServer("0.0.0.0:{$wsPort}", [], $loop);
        $socket->on('connection', function ($conn) {
            $conn->on('data', function ($data) use ($conn) {
                if (! isset($conn->wsEstablished)) {
                    $this->handleHandshake($conn, $data);

                    return;
                }
                if (isset($conn->messageBuffer)) {
                    $conn->messageBuffer->onData($data);
                }
            });
            $conn->on('close', function () use ($conn) {
                unset($this->clients[spl_object_id($conn)]);
            });
        });

        echo "WebSocket listening on ws://0.0.0.0:{$wsPort}/admin/ws/appointments\n";
        echo "Control server on http://127.0.0.1:{$controlPort}/broadcast\n";
        $loop->run();
    }

    private function handleHandshake($conn, string $data): void
    {
        if (! preg_match('#GET /admin/ws/appointments\?token=([^&\s]+)#', $data, $m)) {
            $conn->write("HTTP/1.1 404 Not Found\r\n\r\n");
            $conn->end();

            return;
        }

        $token = urldecode($m[1]);
        $user = PersonalAccessToken::findToken($token)?->tokenable;
        if (! $user) {
            $conn->write("HTTP/1.1 401 Unauthorized\r\n\r\n");
            $conn->end();

            return;
        }

        if (! preg_match('#Sec-WebSocket-Key: (.+)\r\n#', $data, $keyMatch)) {
            $conn->end();

            return;
        }

        $key = trim($keyMatch[1]);
        $accept = base64_encode(sha1($key.'258EAFA5-E914-47DA-95CA-C5AB0DC85B11', true));
        $conn->write(
            "HTTP/1.1 101 Switching Protocols\r\n".
            "Upgrade: websocket\r\n".
            "Connection: Upgrade\r\n".
            "Sec-WebSocket-Accept: {$accept}\r\n\r\n"
        );

        $conn->wsEstablished = true;
        $this->clients[spl_object_id($conn)] = $conn;

        $conn->messageBuffer = new MessageBuffer(
            new CloseFrameChecker,
            function ($msg) {
                // keepalive / ignore inbound
            },
            function ($frame) use ($conn) {
                if ($frame->getOpcode() === Frame::OP_CLOSE) {
                    $conn->end();
                }
            },
            true
        );
    }

    private function broadcast(string $payload): void
    {
        $frame = new Frame($payload, true, Frame::OP_TEXT);
        $encoded = $frame->getContents();

        foreach ($this->clients as $conn) {
            try {
                $conn->write($encoded);
            } catch (\Throwable $e) {
                Log::debug('WS broadcast failed: '.$e->getMessage());
            }
        }
    }
}
