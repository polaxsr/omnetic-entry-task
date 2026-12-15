<?php

declare(strict_types=1);

namespace App\Http;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

/** Builds RFC 9457 Problem Details responses, the one error shape of the API (ADR-0005). */
final class Problem
{
    /**
     * @param array<mixed>         $headers as accepted by Response, e.g. ['Retry-After' => '60']
     * @param array<string, mixed> $extra   additional members, e.g. "violations"
     */
    public static function response(int $status, ?string $detail = null, array $headers = [], array $extra = []): JsonResponse
    {
        $body = [
            'type' => 'about:blank',
            'title' => Response::$statusTexts[$status] ?? 'Error',
            'status' => $status,
        ];
        if (null !== $detail && '' !== $detail) {
            $body['detail'] = $detail;
        }

        return new JsonResponse($body + $extra, $status, ['Content-Type' => 'application/problem+json'] + $headers);
    }
}
