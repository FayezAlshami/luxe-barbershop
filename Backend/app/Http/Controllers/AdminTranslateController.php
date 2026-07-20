<?php

namespace App\Http\Controllers;

use App\Services\TranslationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminTranslateController extends Controller
{
    public function __construct(private readonly TranslationService $translation) {}

    public function translate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'source_locale' => 'required|string|min:2|max:8',
            'text' => 'required|string|max:8000',
            'target_locales' => 'nullable|array',
            'target_locales.*' => 'string',
            'context' => 'nullable|in:service_name,service_description',
        ]);

        $translations = $this->translation->translate(
            $data['source_locale'],
            $data['text'],
            $data['target_locales'] ?? null,
            $data['context'] ?? null
        );

        return response()->json(['translations' => $translations]);
    }
}
