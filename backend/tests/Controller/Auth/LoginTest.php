<?php

declare(strict_types=1);

namespace App\Tests\Controller\Auth;

use App\Tests\ApiTestCase;

final class LoginTest extends ApiTestCase
{
    public function testLogsInWithTheUsernameInAnyCase(): void
    {
        $this->register('Anette');
        $this->request('POST', '/api/auth/logout');

        $response = $this->request('POST', '/api/auth/login', ['username' => 'anette', 'password' => self::PASSWORD]);

        $this->assertStatus(200, $response);
        $this->assertMatchesContract('POST', '/api/auth/login');
        self::assertSame(['username' => 'Anette'], $this->json($response)['user']);
        $this->assertStatus(200, $this->request('GET', '/api/auth/me'));
    }

    public function testALoginFromAnotherSiteIsForbidden(): void
    {
        // Login CSRF (ADR-0005): another site logging the victim into the attacker's account.
        $this->register('Anette');
        $this->client->getCookieJar()->clear();

        $response = $this->request('POST', '/api/auth/login', ['username' => 'Anette', 'password' => self::PASSWORD], ['Sec-Fetch-Site' => 'cross-site']);

        $this->assertStatus(403, $response);
        $this->assertMatchesContract('POST', '/api/auth/login');
        $this->assertStatus(401, $this->request('GET', '/api/auth/me'));
    }

    public function testAWrongPasswordAndAnUnknownUserGetTheSameAnswer(): void
    {
        $this->register('Anette');
        $this->client->getCookieJar()->clear();

        $wrongPassword = $this->request('POST', '/api/auth/login', ['username' => 'Anette', 'password' => 'not the password']);
        $this->assertStatus(401, $wrongPassword);
        $this->assertMatchesContract('POST', '/api/auth/login');

        $unknownUser = $this->request('POST', '/api/auth/login', ['username' => 'nobody', 'password' => 'not the password']);
        $this->assertStatus(401, $unknownUser);
        self::assertSame($wrongPassword->getContent(), $unknownUser->getContent());
    }

    public function testRejectsABodyWithoutCredentials(): void
    {
        $response = $this->request('POST', '/api/auth/login', ['username' => 'Anette']);

        $this->assertStatus(400, $response);
        $this->assertMatchesContract('POST', '/api/auth/login');
    }

    public function testRejectsJsonSentAsPlainText(): void
    {
        // What a cross-site <form enctype="text/plain"> can send: login CSRF (ADR-0005).
        $response = $this->request('POST', '/api/auth/login', '{"username":"Anette","password":"correct horse battery"}', ['Content-Type' => 'text/plain']);

        $this->assertStatus(415, $response);
        $this->assertMatchesContract('POST', '/api/auth/login');
    }

    public function testThrottlesRepeatedFailures(): void
    {
        $this->register('Anette');
        $this->client->getCookieJar()->clear();

        for ($i = 0; $i < 5; ++$i) {
            $this->assertStatus(401, $this->request('POST', '/api/auth/login', ['username' => 'Anette', 'password' => 'guess '.$i]));
        }
        $response = $this->request('POST', '/api/auth/login', ['username' => 'Anette', 'password' => self::PASSWORD]);

        $this->assertStatus(429, $response);
        $this->assertMatchesContract('POST', '/api/auth/login');
        self::assertGreaterThan(0, (int) $response->headers->get('Retry-After'));
    }
}
