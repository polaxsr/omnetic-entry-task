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

    public function testRunsOnlyPinnedScripts(): void
    {
        // The page shares the API's origin: a swapped CDN script could act as the user.
        $response = $this->request('GET', '/api/docs');
        $html = (string) $response->getContent();

        self::assertSame(2, substr_count($html, 'integrity="sha384-'));
        $policy = (string) $response->headers->get('Content-Security-Policy');
        self::assertStringContainsString("default-src 'none'", $policy);
        self::assertMatchesRegularExpression("~script-src https://unpkg\\.com/swagger-ui-dist@[0-9.]+/ 'sha256-[A-Za-z0-9+/=]+'~", $policy);
    }
}
