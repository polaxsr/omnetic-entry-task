<?php

declare(strict_types=1);

namespace App\Tests;

use App\Tests\Contract\OpenApiContract;
use Psr\Cache\CacheItemPoolInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\HttpFoundation\Response;

/** Base class for HTTP tests of the API: same-origin JSON requests checked against the contract. */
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
     * Sends a JSON request from the app's own pages, as a browser marks it. Pass a string to send a
     * raw body, and a null header to leave it out.
     *
     * @param array<mixed>|string|null   $body
     * @param array<string, string|null> $headers
     */
    protected function request(string $method, string $uri, array|string|null $body = null, array $headers = []): Response
    {
        $server = null === $body ? [] : ['CONTENT_TYPE' => 'application/json'];
        foreach (array_filter($headers + ['Sec-Fetch-Site' => 'same-origin'], is_string(...)) as $name => $value) {
            // PHP exposes Content-Type without the HTTP_ prefix.
            $key = 'Content-Type' === $name ? 'CONTENT_TYPE' : 'HTTP_'.strtoupper(str_replace('-', '_', $name));
            $server[$key] = $value;
        }
        $content = \is_array($body) ? json_encode($body, \JSON_THROW_ON_ERROR) : $body;
        // BrowserKit would send the previous URL as Referer, which the origin check also reads.
        $this->client->getHistory()->clear();

        $this->client->request($method, $uri, server: $server, content: $content);

        return $this->client->getResponse();
    }

    /** Registers a user, which logs them in. */
    protected function register(string $username = 'Anette', string $password = self::PASSWORD): void
    {
        $response = $this->request('POST', '/api/auth/register', ['username' => $username, 'password' => $password]);
        self::assertSame(Response::HTTP_CREATED, $response->getStatusCode(), (string) $response->getContent());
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
