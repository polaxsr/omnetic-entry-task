<?php

declare(strict_types=1);

namespace App\Tests\Security;

use App\Tests\ApiTestCase;

/** Order of checks for operations that need a session (ADR-0005): 415, then 401, then 403. */
final class ApiRequestGuardTest extends ApiTestCase
{
    public function testANonJsonBodyIsRejectedFirst(): void
    {
        $response = $this->request('POST', '/api/tasks', 'title=Hi', ['Content-Type' => 'application/x-www-form-urlencoded']);

        $this->assertStatus(415, $response);
        $this->assertMatchesContract('POST', '/api/tasks');
    }

    public function testNoSessionIsUnauthorizedEvenWithAToken(): void
    {
        $response = $this->request('POST', '/api/tasks', ['title' => 'Hi'], ['X-CSRF-Token' => 'anything']);

        $this->assertStatus(401, $response);
        $this->assertMatchesContract('POST', '/api/tasks');
    }

    public function testASessionWithoutTheTokenIsForbidden(): void
    {
        $this->register('Anette');

        $response = $this->request('POST', '/api/tasks', ['title' => 'Hi']);

        $this->assertStatus(403, $response);
        $this->assertMatchesContract('POST', '/api/tasks');
    }

    /**
     * The firewall, logout and the router decode the path before matching it, so the guard must
     * too: an encoded letter must not walk around it.
     */
    public function testEncodedPathsGetTheSameChecks(): void
    {
        $token = $this->register('Anette');

        $this->assertStatus(405, $this->request('GET', '/api/auth/%6Cogout'));
        $this->assertStatus(403, $this->request('POST', '/%61pi/auth/logout'));
        $this->assertStatus(415, $this->request('POST', '/%61pi/auth/logout', 'x', ['Content-Type' => 'text/plain', 'X-CSRF-Token' => $token]));
        $this->assertStatus(200, $this->request('GET', '/api/auth/me'));
    }

    public function testReadsNeedNoToken(): void
    {
        $this->register('Anette');

        $this->assertStatus(200, $this->request('GET', '/api/auth/me'));
    }
}
