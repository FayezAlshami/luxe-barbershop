<?php

namespace App\Services;

use Stichoza\GoogleTranslate\GoogleTranslate;

class TranslationService
{
    private const LOCALES = ['en', 'ar', 'fr', 'nl', 'tr'];

    public function translate(string $sourceLocale, string $text, ?array $targetLocales = null, ?string $context = null): array
    {
        $targets = $targetLocales ?: array_values(array_filter(self::LOCALES, fn ($l) => $l !== $sourceLocale));
        $translations = [];

        foreach ($targets as $locale) {
            if ($locale === $sourceLocale) {
                $translations[$locale] = $text;
                continue;
            }

            $protected = $this->protectPlaceholders($text);
            $translated = $this->translateText($protected['text'], $sourceLocale, $locale);
            $translations[$locale] = $this->restorePlaceholders($translated, $protected['map']);
        }

        return $translations;
    }

    private function translateText(string $text, string $from, string $to): string
    {
        if (config('barber.translation_provider') === 'google_cloud' && class_exists(\Google\Cloud\Translate\V2\TranslateClient::class)) {
            $client = new \Google\Cloud\Translate\V2\TranslateClient([
                'projectId' => config('barber.google_cloud_project_id'),
                'keyFilePath' => config('barber.google_application_credentials') ?: null,
            ]);
            $result = $client->translate($text, ['source' => $from, 'target' => $to]);

            return $result['text'] ?? $text;
        }

        $translator = new GoogleTranslate;
        $translator->setSource($from);
        $translator->setTarget($to);

        return $translator->translate($text) ?? $text;
    }

    private function protectPlaceholders(string $text): array
    {
        $map = [];
        $i = 0;
        $patterns = [
            '/\{[^}]+\}/',
            '/%s/',
            '/<[^>]+>/',
        ];
        foreach ($patterns as $pattern) {
            $text = preg_replace_callback($pattern, function ($m) use (&$map, &$i) {
                $key = "___PH{$i}___";
                $map[$key] = $m[0];
                $i++;

                return $key;
            }, $text);
        }

        return ['text' => $text, 'map' => $map];
    }

    private function restorePlaceholders(string $text, array $map): string
    {
        foreach ($map as $key => $original) {
            $text = str_replace($key, $original, $text);
        }

        return $text;
    }
}
