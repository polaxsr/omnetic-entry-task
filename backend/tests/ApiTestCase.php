<?php

declare(strict_types=1);

namespace App\Tests;

use App\Tests\Contract\OpenApiContract;
use Psr\Cache\CacheItemPoolInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\HttpFoundation\Response;

/**
 * Base class for HTTP tests of the API: JSON requests, the session's CSRF token, and checks
 * against the OpenAPI contract.
 */
abstract class ApiTestCase extends WebTestCase
{
    protected const string PASSWORD = 'correct horse battery';

    protected KernelBrowser $client;

    protected function setUp(): void
    {
        $this->client = static::createClient();

        // Rate limiter state lives in a cache pool that outlives one test; start every test fresh.
        $pool = static::getContainer()->get('cache.rate_limiter');
        self::assertInstanceOf(CacheItemPoolInterface::class, $pool);
        $pool->clear();
    }

    /**
     * Sends a JSON request. Pass a string to send a raw body.
     *
     * @param array<mixed>|string|null $body
     * @param array<string, string>    $headers
     */
    protected function request(string $method, string $uri, array|string|null $body = null, array $headers = []): Response
    {
        $server = null === $body ? [] : ['CONTENT_TYPE' => 'application/json'];
        foreach ($headers as $name => $value) {
            // PHP exposes Content-Type without the HTTP_ prefix.
            $key = 'Content-Type' === $name ? 'CONTENT_TYPE' : 'HTTP_'.strtoupper(str_replace('-', '_', $name));
            $server[$key] = $value;
        }
        $content = \is_array($body) ? json_encode($body, \JSON_THROW_ON_ERROR) : $body;

        $this->client->request($method, $uri, server: $server, content: $content);

        return $this->client->getResponse();
    }

    /** Registers a user (which logs them in) and returns the session's CSRF token. */
    protected function register(string $username = 'Anette', string $password = self::PASSWORD): string
    {
        $response = $this->request('POST', '/api/auth/register', ['username' => $username, 'password' => $password]);
        self::assertSame(Response::HTTP_CREATED, $response->getStatusCode(), (string) $response->getContent());

        return $this->csrfToken($response);
    }

    protected function csrfToken(Response $response): string
    {
        $token = $this->json($response)['csrfToken'] ?? null;
        self::assertIsString($token);

        return $token;
    }

    /** @return array<mixed> */
    protected function json(Response $response): array
    {
        $data = json_decode((string) $response->getContent(), true, 512, \JSON_THROW_ON_ERROR);
        self::assertIsArray($data);

        return $data;
    }

    /** Asserts that the last response matches the contract of the operation (path as documented). */
    protected function assertMatchesContract(string $method, string $path): void
    {
        $violations = OpenApiContract::get()->violations($method, $path, $this->client->getResponse());
        self::assertSame([], $violations, implode("\n", $violations));
    }

    protected function assertStatus(int $expected, Response $response): void
    {
        self::assertSame($expected, $response->getStatusCode(), (string) $response->getContent());
    }
}
