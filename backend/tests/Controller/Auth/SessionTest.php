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

    public function testMeReturnsTheUserAndAWorkingToken(): void
    {
        $this->register('Anette');

        $me = $this->request('GET', '/api/auth/me');

        $this->assertStatus(200, $me);
        $this->assertMatchesContract('GET', '/api/auth/me');
        $this->assertStatus(204, $this->request('POST', '/api/auth/logout', headers: ['X-CSRF-Token' => $this->csrfToken($me)]));
    }

    public function testLogoutEndsTheSession(): void
    {
        $token = $this->register('Anette');

        $response = $this->request('POST', '/api/auth/logout', headers: ['X-CSRF-Token' => $token]);

        $this->assertStatus(204, $response);
        $this->assertMatchesContract('POST', '/api/auth/logout');
        $this->assertStatus(401, $this->request('GET', '/api/auth/me'));
    }

    public function testLogoutWithoutTheTokenIsForbidden(): void
    {
        $this->register('Anette');

        $this->assertStatus(403, $this->request('POST', '/api/auth/logout'));
        $this->assertMatchesContract('POST', '/api/auth/logout');
        $this->assertStatus(403, $this->request('POST', '/api/auth/logout', headers: ['X-CSRF-Token' => 'forged']));
        $this->assertStatus(200, $this->request('GET', '/api/auth/me'));
    }

    public function testLogoutWithANonJsonBodyIsRejected(): void
    {
        $token = $this->register('Anette');

        $this->assertStatus(415, $this->request('POST', '/api/auth/logout', 'bye', ['Content-Type' => 'text/plain', 'X-CSRF-Token' => $token]));
        $this->assertMatchesContract('POST', '/api/auth/logout');
    }

    public function testLogoutWithoutASessionIsUnauthorized(): void
    {
        $this->assertStatus(401, $this->request('POST', '/api/auth/logout', headers: ['X-CSRF-Token' => 'anything']));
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
