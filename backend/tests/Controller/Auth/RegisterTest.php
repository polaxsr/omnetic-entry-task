<?php

declare(strict_types=1);

namespace App\Tests\Controller\Auth;

use App\Tests\ApiTestCase;

final class RegisterTest extends ApiTestCase
{
    public function testCreatesTheAccountAndLogsTheUserIn(): void
    {
        $response = $this->request('POST', '/api/auth/register', ['username' => 'Anette', 'password' => self::PASSWORD]);

        $this->assertStatus(201, $response);
        $this->assertMatchesContract('POST', '/api/auth/register');
        self::assertSame(['username' => 'Anette'], $this->json($response)['user']);

        $me = $this->request('GET', '/api/auth/me');
        $this->assertStatus(200, $me);
        self::assertSame(['username' => 'Anette'], $this->json($me)['user']);
    }

    public function testTheSessionCookieIsHiddenFromScriptsAndOtherSites(): void
    {
        // Tests use Symfony's mock session storage, which sends no real cookie, so check the
        // options PHP's session handling gets in the app (the real header was checked with curl).
        $options = static::getContainer()->getParameter('session.storage.options');

        self::assertSame('zentask_session', $options['name']);
        self::assertTrue($options['cookie_httponly']);
        self::assertSame('lax', $options['cookie_samesite']);
    }

    public function testUsernamesAreUniqueRegardlessOfCase(): void
    {
        $this->register('Anette');

        $response = $this->request('POST', '/api/auth/register', ['username' => 'anette', 'password' => self::PASSWORD]);

        $this->assertStatus(409, $response);
        $this->assertMatchesContract('POST', '/api/auth/register');
    }

    public function testReportsEveryInvalidField(): void
    {
        $response = $this->request('POST', '/api/auth/register', ['username' => 'a!', 'password' => 'short']);

        $this->assertStatus(422, $response);
        $this->assertMatchesContract('POST', '/api/auth/register');
        $violations = $this->json($response)['violations'];
        self::assertIsArray($violations);
        self::assertEqualsCanonicalizing(['username', 'username', 'password'], array_column($violations, 'propertyPath'));
    }

    public function testReportsMissingFields(): void
    {
        $response = $this->request('POST', '/api/auth/register', []);

        $this->assertStatus(422, $response);
        $this->assertMatchesContract('POST', '/api/auth/register');
    }

    public function testRejectsMalformedJson(): void
    {
        $response = $this->request('POST', '/api/auth/register', '{"username":');

        $this->assertStatus(400, $response);
        $this->assertMatchesContract('POST', '/api/auth/register');
    }

    public function testLimitsRegistrationsPerClient(): void
    {
        for ($i = 0; $i < 10; ++$i) {
            $this->register('user'.$i);
        }

        $response = $this->request('POST', '/api/auth/register', ['username' => 'one_too_many', 'password' => self::PASSWORD]);

        $this->assertStatus(429, $response);
        $this->assertMatchesContract('POST', '/api/auth/register');
        self::assertGreaterThan(0, (int) $response->headers->get('Retry-After'));
    }
}
