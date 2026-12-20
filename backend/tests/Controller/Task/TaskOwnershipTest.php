<?php

declare(strict_types=1);

namespace App\Tests\Controller\Task;

/** A user only ever sees or touches their own tasks; someone else's are 404 (ADR-0005). */
final class TaskOwnershipTest extends TaskTestCase
{
    public function testKeysArePerUser(): void
    {
        $this->actAsNewUser('Anette');
        self::assertSame('ZEN00001', $this->createTask('Anette’s first')['key']);

        $this->actAsNewUser('Bob');
        self::assertSame('ZEN00001', $this->createTask('Bob’s first')['key']);
        self::assertSame('Bob’s first', $this->json($this->request('GET', '/api/tasks/ZEN00001'))['title']);
    }

    public function testAnotherUsersTaskIsNotFound(): void
    {
        $this->actAsNewUser('Anette');
        $this->createTask('First');
        $this->createTask('Private');

        $this->actAsNewUser('Bob');
        self::assertSame([], $this->json($this->request('GET', '/api/tasks'))['items']);

        $this->assertStatus(404, $this->request('GET', '/api/tasks/ZEN00002'));
        $this->assertMatchesContract('GET', '/api/tasks/{key}');
        $this->assertStatus(404, $this->request('PATCH', '/api/tasks/ZEN00002', ['title' => 'Mine now']));
        $this->assertMatchesContract('PATCH', '/api/tasks/{key}');
        $this->assertStatus(404, $this->request('DELETE', '/api/tasks/ZEN00002'));
        $this->assertMatchesContract('DELETE', '/api/tasks/{key}');

        $this->actAs('Anette');
        self::assertSame('Private', $this->json($this->request('GET', '/api/tasks/ZEN00002'))['title']);
    }
}
