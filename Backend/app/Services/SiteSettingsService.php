<?php

namespace App\Services;

use App\Models\SiteSetting;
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
        $branchIds = config('barber.branch_ids', []);

        $logoFilename = $settings->get('site.logo_filename')?->value;
        $branchSectionImages = [];
        $branchSocial = [];
        $branchContact = [];
        $branchHours = [];

        foreach ($branchIds as $bid) {
            $branchSectionImages[$bid] = $this->branchSectionUrl($settings, $bid);
            $branchSocial[$bid] = $this->decodeJson($settings->get("branch_social_{$bid}")?->value) ?? ['instagram' => '', 'facebook' => ''];
            $branchContact[$bid] = $this->decodeJson($settings->get("branch_contact_{$bid}")?->value) ?? $this->defaultContact();
            $branchHours[$bid] = $this->decodeJson($settings->get("branch_hours_{$bid}")?->value) ?? $this->defaultHours();
        }

        return [
            'logo_url' => $logoFilename ? $this->staticUrl('logo', $logoFilename) : null,
            'logo_path' => $logoFilename ? "/static/logo/{$logoFilename}" : null,
            'logo_filename' => $logoFilename,
            'updated_at' => $settings->get('site.logo_filename')?->updated_at?->toIso8601String(),
            'brand_wordmark' => $settings->get('site.brand_wordmark')?->value ?: 'LUXE',
            'branch_section_images' => $branchSectionImages,
            'branch_social_links' => $branchSocial,
            'branch_contact' => $branchContact,
            'branch_hours' => $branchHours,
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
    }

    public function uploadBranchSection(string $branchId, UploadedFile $file): void
    {
        $this->assertBranch($branchId);
        $this->validateImage($file, ['jpg', 'jpeg', 'png', 'webp', 'svg'], 8 * 1024 * 1024);
        $filename = $this->storeFile($file, 'branch-section');
        $this->set("branch_section_image_{$branchId}", $filename);
    }

    public function deleteBranchSection(string $branchId): void
    {
        $this->assertBranch($branchId);
        $key = "branch_section_image_{$branchId}";
        $row = SiteSetting::find($key);
        if ($row && $row->value) {
            Storage::disk('branch-section')->delete($row->value);
        }
        SiteSetting::where('key', $key)->delete();
    }

    public function setBranchSocial(string $branchId, array $data): void
    {
        $this->assertBranch($branchId);
        $this->set("branch_social_{$branchId}", json_encode([
            'instagram' => $this->sanitizeUrl($data['instagram'] ?? ''),
            'facebook' => $this->sanitizeUrl($data['facebook'] ?? ''),
        ]));
    }

    public function setBranchContact(string $branchId, array $data): void
    {
        $this->assertBranch($branchId);
        $this->set("branch_contact_{$branchId}", json_encode($data));
    }

    public function setBranchHours(string $branchId, array $data): void
    {
        $this->assertBranch($branchId);
        $this->set("branch_hours_{$branchId}", json_encode($data));
    }

    public function getBranchContact(string $branchId): array
    {
        $this->assertBranch($branchId);
        $row = SiteSetting::find("branch_contact_{$branchId}");

        return $this->decodeJson($row?->value) ?? $this->defaultContact();
    }

    private function set(string $key, string $value): void
    {
        SiteSetting::updateOrCreate(
            ['key' => $key],
            ['value' => $value, 'updated_at' => Carbon::now('UTC')]
        );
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

    private function sanitizeUrl(string $url): string
    {
        $url = trim($url);
        if ($url === '') {
            return '';
        }
        if (! preg_match('#^https?://#i', $url)) {
            abort(400, 'Invalid URL');
        }

        return substr($url, 0, 512);
    }

    private function branchSectionUrl($settings, string $branchId): ?string
    {
        $filename = $settings->get("branch_section_image_{$branchId}")?->value;
        if (! $filename) {
            return null;
        }

        return $this->staticUrl('branch-section', $filename);
    }

    private function staticUrl(string $area, string $filename): string
    {
        return config('barber.public_base_url')."/static/{$area}/{$filename}";
    }

    private function decodeJson(?string $value): ?array
    {
        if (! $value) {
            return null;
        }
        $decoded = json_decode($value, true);

        return is_array($decoded) ? $decoded : null;
    }

    private function assertBranch(string $branchId): void
    {
        if (! in_array($branchId, config('barber.branch_ids', []), true)) {
            abort(400, 'Invalid branch id');
        }
    }

    private function defaultContact(): array
    {
        return [
            'phone_1' => '', 'phone_1_type' => 'mobile',
            'phone_2' => '', 'phone_2_type' => 'landline',
            'whatsapp_slot' => 1, 'footer_primary_slot' => 1,
        ];
    }

    private function defaultHours(): array
    {
        return ['en' => '', 'ar' => '', 'fr' => '', 'nl' => '', 'tr' => ''];
    }
}
