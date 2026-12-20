<?php

declare(strict_types=1);

namespace App\Tests\Controller\Task;

use App\Tests\ApiTestCase;

abstract class TaskTestCase extends ApiTestCase
{
    /** Registers a user and continues as them. */
    protected function actAsNewUser(string $username): void
    {
        $this->client->getCookieJar()->clear();
        $this->register($username);
    }

    /** Logs an existing user in and continues as them. */
    protected function actAs(string $username): void
    {
        $this->client->getCookieJar()->clear();
        $this->assertStatus(200, $this->request('POST', '/api/auth/login', ['username' => $username, 'password' => self::PASSWORD]));
    }

    /** @return array<mixed> the created task */
    protected function createTask(string $title, ?string $description = null): array
    {
        $body = null === $description ? ['title' => $title] : ['title' => $title, 'description' => $description];
        $response = $this->request('POST', '/api/tasks', $body);
        $this->assertStatus(201, $response);

        return $this->json($response);
    }
}
