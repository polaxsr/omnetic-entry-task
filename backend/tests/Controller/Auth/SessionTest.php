<?php

declare(strict_types=1);

namespace App\Tests\Controller\Auth;

use App\Tests\ApiTestCase;

final class SessionTest extends ApiTestCase
{
    public function testMeWithoutASessionIsUnauthorized(): void
    {
        $this->assertStatus(401, $this->request('GET', '/api/auth/me'));
        $this->assertMatchesContract('GET', '/api/auth/me');
    }

    public function testMeReturnsTheUser(): void
    {
        $this->register('Anette');

        $me = $this->request('GET', '/api/auth/me');

        $this->assertStatus(200, $me);
        $this->assertMatchesContract('GET', '/api/auth/me');
        self::assertSame(['user' => ['username' => 'Anette']], $this->json($me));
    }

    public function testLogoutEndsTheSession(): void
    {
        $this->register('Anette');

        $response = $this->request('POST', '/api/auth/logout');

        $this->assertStatus(204, $response);
        $this->assertMatchesContract('POST', '/api/auth/logout');
        self::assertSame([], $this->client->getCookieJar()->all(), 'Logout leaves no session cookie.');
        $this->assertStatus(401, $this->request('GET', '/api/auth/me'));
    }

    public function testLogoutFromAnotherSiteIsForbidden(): void
    {
        $this->register('Anette');

        $this->assertStatus(403, $this->request('POST', '/api/auth/logout', headers: ['Sec-Fetch-Site' => 'cross-site']));
        $this->assertMatchesContract('POST', '/api/auth/logout');
        $this->assertStatus(200, $this->request('GET', '/api/auth/me'));
    }

    public function testLogoutWithANonJsonBodyIsRejected(): void
    {
        $this->register('Anette');

        $this->assertStatus(415, $this->request('POST', '/api/auth/logout', 'bye', ['Content-Type' => 'text/plain']));
        $this->assertMatchesContract('POST', '/api/auth/logout');
    }

    public function testLogoutWithoutASessionIsUnauthorized(): void
    {
        $this->assertStatus(401, $this->request('POST', '/api/auth/logout'));
        $this->assertMatchesContract('POST', '/api/auth/logout');
    }

    public function testLogoutByLinkIsRefused(): void
    {
        // A link or <img> on another site sends the cookie with SameSite=Lax; it must not log out.
        $this->register('Anette');

        $response = $this->request('GET', '/api/auth/logout');

        $this->assertStatus(405, $response);
        self::assertSame('POST', $response->headers->get('Allow'));
        // The contract documents logout's 405 under POST, the operation it belongs to.
        $this->assertMatchesContract('POST', '/api/auth/logout');
        $this->assertStatus(200, $this->request('GET', '/api/auth/me'));
    }
}
