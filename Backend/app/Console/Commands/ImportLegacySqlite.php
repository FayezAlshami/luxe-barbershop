<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use PDO;

class ImportLegacySqlite extends Command
{
    protected $signature = 'app:import-legacy-sqlite {path?}';

    protected $description = 'Import data from legacy SQLite barber_dev.db into MySQL';

    public function handle(): int
    {
        $path = $this->argument('path')
            ?? base_path('../_legacy_backup/barber_dev.db');

        if (! file_exists($path)) {
            $this->error("SQLite file not found: {$path}");

            return self::FAILURE;
        }

        $sqlite = new PDO('sqlite:'.$path);
        $sqlite->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

        DB::transaction(function () use ($sqlite) {
            $this->importTable($sqlite, 'admin_users', ['id', 'username', 'phone', 'password_hash', 'role', 'created_at']);
            $this->importTable($sqlite, 'services');
            $this->importTable($sqlite, 'appointments');
            $this->importTable($sqlite, 'slot_occupancy');
            $this->importTable($sqlite, 'closed_days');
            $this->importTable($sqlite, 'gallery_images');
            $this->importTable($sqlite, 'review_images');
            $this->importTable($sqlite, 'site_settings');
        });

        $this->copyUploads();
        $this->info('Legacy data imported successfully.');

        return self::SUCCESS;
    }

    private function importTable(PDO $sqlite, string $table, ?array $columns = null): void
    {
        $rows = $sqlite->query("SELECT * FROM {$table}")->fetchAll(PDO::FETCH_ASSOC);
        if (empty($rows)) {
            $this->line("  {$table}: 0 rows (skipped)");

            return;
        }

        foreach ($rows as $row) {
            if ($table === 'admin_users' && empty($row['username'])) {
                $row['username'] = 'legacy_'.$row['id'];
            }
            DB::table($table)->updateOrInsert(
                $this->primaryKey($table, $row),
                $row
            );
        }

        $this->line("  {$table}: ".count($rows).' rows');
    }

    private function primaryKey(string $table, array $row): array
    {
        return match ($table) {
            'admin_users' => ['id' => $row['id']],
            'services' => ['id' => $row['id']],
            'appointments' => ['id' => $row['id']],
            'slot_occupancy' => ['booking_date' => $row['booking_date'], 'time_slot' => $row['time_slot']],
            'closed_days' => ['closed_date' => $row['closed_date']],
            'gallery_images' => ['id' => $row['id']],
            'review_images' => ['id' => $row['id']],
            'site_settings' => ['key' => $row['key']],
            default => $row,
        };
    }

    private function copyUploads(): void
    {
        $src = base_path('../_legacy_backup/uploads');
        if (! is_dir($src)) {
            return;
        }

        $map = [
            'gallery' => 'gallery',
            'reviews' => 'reviews',
            'services' => 'services',
            'logo' => 'logo',
            'branch-section' => 'branch-section',
        ];

        foreach ($map as $subdir => $disk) {
            $from = "{$src}/{$subdir}";
            if (! is_dir($from)) {
                continue;
            }
            $to = storage_path("app/public/{$disk}");
            if (! is_dir($to)) {
                mkdir($to, 0755, true);
            }
            foreach (glob("{$from}/*") as $file) {
                if (is_file($file)) {
                    copy($file, "{$to}/".basename($file));
                }
            }
            $this->line("  copied uploads/{$subdir}");
        }
    }
}
