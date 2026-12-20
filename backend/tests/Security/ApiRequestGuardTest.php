<?php

declare(strict_types=1);

namespace App\Tests\Security;

use App\Tests\ApiTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

/** Order of checks for operations that need a session (ADR-0005): 415, then 403, then 401. */
final class ApiRequestGuardTest extends ApiTestCase
{
    public function testANonJsonBodyIsRejectedFirst(): void
    {
        $response = $this->request('POST', '/api/tasks', 'title=Hi', ['Content-Type' => 'application/x-www-form-urlencoded']);

        $this->assertStatus(415, $response);
        $this->assertMatchesContract('POST', '/api/tasks');
    }

    public function testASameOriginChangeNeedsNoToken(): void
    {
        $this->register('Anette');

        $this->assertStatus(201, $this->request('POST', '/api/tasks', ['title' => 'Hi']));
        $this->assertStatus(201, $this->request('POST', '/api/tasks', ['title' => 'Hi'], ['Sec-Fetch-Site' => null, 'Origin' => 'http://localhost']));
        $this->assertStatus(201, $this->request('POST', '/api/tasks', ['title' => 'Hi'], ['Sec-Fetch-Site' => null, 'Referer' => 'http://localhost/tasks/new']));
    }

    /** @return iterable<string, array{array<string, string|null>}> */
    public static function requestsFromElsewhere(): iterable
    {
        yield 'another site' => [['Sec-Fetch-Site' => 'cross-site']];
        // A sibling subdomain is the same site for SameSite cookies, but not the same origin.
        yield 'a sibling subdomain' => [['Sec-Fetch-Site' => 'same-site']];
        // Typed in the address bar or opened from a bookmark: no page of ours sent it.
        yield 'a user-initiated request' => [['Sec-Fetch-Site' => 'none']];
        yield 'a foreign Origin, no Sec-Fetch-Site' => [['Sec-Fetch-Site' => null, 'Origin' => 'https://evil.example']];
        yield 'a foreign Referer, no Origin' => [['Sec-Fetch-Site' => null, 'Referer' => 'https://evil.example/page']];
        yield 'no origin information at all' => [['Sec-Fetch-Site' => null]];
    }

    /** @param array<string, string|null> $headers */
    #[DataProvider('requestsFromElsewhere')]
    public function testAChangeFromElsewhereIsForbidden(array $headers): void
    {
        $this->register('Anette');

        $response = $this->request('POST', '/api/tasks', ['title' => 'Hi'], $headers);

        $this->assertStatus(403, $response);
        $this->assertMatchesContract('POST', '/api/tasks');
        $this->assertStatus(403, $this->request('DELETE', '/api/tasks/ZEN00001', headers: $headers));
        $this->assertStatus(403, $this->request('PATCH', '/api/tasks/ZEN00001', ['completed' => true], $headers));
    }

    public function testARegistrationFromAnotherSiteIsForbidden(): void
    {
        $response = $this->request('POST', '/api/auth/register', ['username' => 'Anette', 'password' => self::PASSWORD], ['Sec-Fetch-Site' => 'cross-site']);

        $this->assertStatus(403, $response);
        $this->assertMatchesContract('POST', '/api/auth/register');
        $this->assertStatus(401, $this->request('GET', '/api/auth/me'));
    }

    public function testNoSessionIsUnauthorized(): void
    {
        $response = $this->request('POST', '/api/tasks', ['title' => 'Hi']);

        $this->assertStatus(401, $response);
        $this->assertMatchesContract('POST', '/api/tasks');
    }

    /**
     * The firewall, logout and the router decode the path before matching it, so the guard must
     * too: an encoded letter must not walk around it.
     */
    public function testEncodedPathsGetTheSameChecks(): void
    {
        $this->register('Anette');

        $this->assertStatus(405, $this->request('GET', '/api/auth/%6Cogout'));
        $this->assertStatus(403, $this->request('POST', '/%61pi/auth/logout', headers: ['Sec-Fetch-Site' => 'cross-site']));
        $this->assertStatus(403, $this->request('POST', '/%61pi/tasks', ['title' => 'Hi'], ['Sec-Fetch-Site' => 'cross-site']));
        $this->assertStatus(415, $this->request('POST', '/%61pi/auth/logout', 'x', ['Content-Type' => 'text/plain']));
        $this->assertStatus(200, $this->request('GET', '/api/auth/me'));
    }

    public function testReadsFromElsewhereAreAllowed(): void
    {
        // A cross-site read cannot change anything, and the browser keeps its answer from the page.
        $this->register('Anette');

        $this->assertStatus(200, $this->request('GET', '/api/auth/me', headers: ['Sec-Fetch-Site' => 'cross-site']));
    }
}
