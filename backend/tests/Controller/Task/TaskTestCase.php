<?php

declare(strict_types=1);

namespace App\Tests\Controller\Task;

use App\Tests\ApiTestCase;
use Symfony\Component\HttpFoundation\Response;

abstract class TaskTestCase extends ApiTestCase
{
    protected string $token = '';

    /** Registers a user and continues as them. */
    protected function actAsNewUser(string $username): void
    {
        $this->client->getCookieJar()->clear();
        $this->token = $this->register($username);
    }

    /** Logs an existing user in and continues as them. */
    protected function actAs(string $username): void
    {
        $this->client->getCookieJar()->clear();
        $this->token = $this->csrfToken($this->request('POST', '/api/auth/login', ['username' => $username, 'password' => self::PASSWORD]));
    }

    /** @param array<mixed>|string|null $body */
    protected function send(string $method, string $uri, array|string|null $body = null): Response
    {
        return $this->request($method, $uri, $body, ['X-CSRF-Token' => $this->token]);
    }

    /** @return array<mixed> the created task */
    protected function createTask(string $title, ?string $description = null): array
    {
        $body = null === $description ? ['title' => $title] : ['title' => $title, 'description' => $description];
        $response = $this->send('POST', '/api/tasks', $body);
        $this->assertStatus(201, $response);

        return $this->json($response);
    }
}
