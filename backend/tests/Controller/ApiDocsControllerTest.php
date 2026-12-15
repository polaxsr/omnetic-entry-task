<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Tests\ApiTestCase;
use App\Tests\Contract\OpenApiContract;

final class ApiDocsControllerTest extends ApiTestCase
{
    public function testServesTheContract(): void
    {
        $response = $this->request('GET', '/api/openapi.yaml');

        $this->assertStatus(200, $response);
        self::assertStringStartsWith('application/yaml', (string) $response->headers->get('Content-Type'));
        self::assertSame(file_get_contents(OpenApiContract::PATH), $response->getContent());
    }

    public function testServesSwaggerUi(): void
    {
        $response = $this->request('GET', '/api/docs');

        $this->assertStatus(200, $response);
        self::assertStringContainsString('swagger-ui', (string) $response->getContent());
        self::assertStringContainsString('/api/openapi.yaml', (string) $response->getContent());
    }
}
