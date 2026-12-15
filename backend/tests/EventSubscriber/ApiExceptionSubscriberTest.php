<?php

declare(strict_types=1);

namespace App\Tests\EventSubscriber;

use App\Tests\ApiTestCase;

final class ApiExceptionSubscriberTest extends ApiTestCase
{
    public function testUnknownEndpointsDoNotEchoTheRequest(): void
    {
        $this->register('Anette');

        $response = $this->request('GET', '/api/nope', headers: ['Host' => 'evil.example']);

        $this->assertStatus(404, $response);
        self::assertSame('application/problem+json', $response->headers->get('Content-Type'));
        self::assertSame('No such endpoint.', $this->json($response)['detail']);
        self::assertStringNotContainsString('evil.example', (string) $response->getContent());
    }
}
