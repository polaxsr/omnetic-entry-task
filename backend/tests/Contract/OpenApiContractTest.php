<?php

declare(strict_types=1);

namespace App\Tests\Contract;

use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

/** The contract check must be able to fail, or every contract assertion is worthless. */
final class OpenApiContractTest extends TestCase
{
    public function testAcceptsAResponseThatMatchesTheSchema(): void
    {
        $response = new JsonResponse(['status' => 'ok', 'database' => 'ok']);

        self::assertSame([], OpenApiContract::get()->violations('GET', '/api/health', $response));
    }

    public function testRejectsABodyThatBreaksTheSchema(): void
    {
        $response = new JsonResponse(['status' => 'fine']);

        self::assertNotSame([], OpenApiContract::get()->violations('GET', '/api/health', $response));
    }

    public function testRejectsAnUndocumentedStatus(): void
    {
        $response = new JsonResponse(['status' => 'ok', 'database' => 'ok'], Response::HTTP_ACCEPTED);

        self::assertSame(
            ['GET /api/health 202: the status is not documented.'],
            OpenApiContract::get()->violations('GET', '/api/health', $response),
        );
    }

    public function testRejectsAnUndocumentedMediaType(): void
    {
        $response = new Response('ok', Response::HTTP_OK, ['Content-Type' => 'text/plain']);

        self::assertSame(
            ['GET /api/health 200: media type "text/plain" is not documented.'],
            OpenApiContract::get()->violations('GET', '/api/health', $response),
        );
    }

    public function testHandlesPathsWithParameters(): void
    {
        $task = ['key' => 'ZEN00001', 'title' => 'Hi', 'description' => '', 'completed' => false, 'createdAt' => '2026-12-15T09:30:00+00:00', 'updatedAt' => '2026-12-15T09:30:00+00:00'];

        self::assertSame([], OpenApiContract::get()->violations('GET', '/api/tasks/{key}', new JsonResponse($task)));
        self::assertNotSame([], OpenApiContract::get()->violations('GET', '/api/tasks/{key}', new JsonResponse(['key' => 'ZEN00001'])));
    }

    public function testFollowsReferencesToSharedResponses(): void
    {
        $problem = new JsonResponse(['type' => 'about:blank', 'title' => 'Unauthorized', 'status' => 401], 401, ['Content-Type' => 'application/problem+json']);
        $notAProblem = new JsonResponse(['error' => 'nope'], 401, ['Content-Type' => 'application/problem+json']);

        self::assertSame([], OpenApiContract::get()->violations('GET', '/api/auth/me', $problem));
        self::assertNotSame([], OpenApiContract::get()->violations('GET', '/api/auth/me', $notAProblem));
    }
}
