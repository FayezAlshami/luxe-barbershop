<?php

namespace App\Services;

use App\Models\SiteSetting;
use App\Support\ContentCacheInvalidator;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class SiteSettingsService
{
    private const BRAND_WORDMARK_MAX = 32;

    public function getAll(): array
    {
        $settings = SiteSetting::all()->keyBy('key');
        $logoFilename = $settings->get('site.logo_filename')?->value;

        return [
            'logo_url' => $logoFilename ? $this->staticUrl('logo', $logoFilename) : null,
            'logo_path' => $logoFilename ? "/static/logo/{$logoFilename}" : null,
            'logo_filename' => $logoFilename,
            'updated_at' => $settings->get('site.logo_filename')?->updated_at?->toIso8601String(),
            'brand_wordmark' => $settings->get('site.brand_wordmark')?->value ?: 'LUXE',
        ];
    }

    public function setBrandWordmark(string $text): void
    {
        $clean = substr(preg_replace('/[<>"\x60]/', '', $text), 0, self::BRAND_WORDMARK_MAX);
        $this->set('site.brand_wordmark', $clean);
    }

    public function uploadLogo(UploadedFile $file): void
    {
        $this->validateImage($file, ['jpg', 'jpeg', 'png', 'webp', 'svg'], 5 * 1024 * 1024);
        $filename = $this->storeFile($file, 'logo');
        $this->set('site.logo_filename', $filename);
    }

    public function deleteLogo(): void
    {
        $row = SiteSetting::find('site.logo_filename');
        if ($row && $row->value) {
            Storage::disk('logo')->delete($row->value);
        }
        SiteSetting::where('key', 'site.logo_filename')->delete();
        ContentCacheInvalidator::settingsChanged();
    }

    private function set(string $key, string $value): void
    {
        SiteSetting::updateOrCreate(
            ['key' => $key],
            ['value' => $value, 'updated_at' => Carbon::now('UTC')]
        );
        ContentCacheInvalidator::settingsChanged();
    }

    private function storeFile(UploadedFile $file, string $disk): string
    {
        $ext = strtolower($file->getClientOriginalExtension());
        $filename = Str::uuid()->toString().'.'.$ext;
        $file->storeAs('', $filename, $disk);

        return $filename;
    }

    private function validateImage(UploadedFile $file, array $allowed, int $maxBytes): void
    {
        $ext = strtolower($file->getClientOriginalExtension());
        if (! in_array($ext, $allowed, true)) {
            abort(400, 'Invalid file type');
        }
        if ($file->getSize() > $maxBytes) {
            abort(400, 'File too large');
        }
    }

    private function staticUrl(string $area, string $filename): string
    {
        return config('barber.public_base_url')."/static/{$area}/{$filename}";
    }
}
