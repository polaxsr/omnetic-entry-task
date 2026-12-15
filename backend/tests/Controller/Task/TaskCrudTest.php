<?php

declare(strict_types=1);

namespace App\Tests\Controller\Task;

final class TaskCrudTest extends TaskTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->actAsNewUser('Anette');
    }

    public function testCreatesIncompleteTasksWithSequentialKeys(): void
    {
        $response = $this->send('POST', '/api/tasks', ['title' => 'Meeting with the contributors', 'description' => 'Agree on the outline.']);

        $this->assertStatus(201, $response);
        $this->assertMatchesContract('POST', '/api/tasks');
        self::assertSame('/api/tasks/ZEN00001', $response->headers->get('Location'));
        $task = $this->json($response);
        self::assertSame('ZEN00001', $task['key']);
        self::assertSame('Meeting with the contributors', $task['title']);
        self::assertSame('Agree on the outline.', $task['description']);
        self::assertFalse($task['completed']);

        self::assertSame('ZEN00002', $this->createTask('Second')['key']);
        self::assertSame('ZEN00003', $this->createTask('Third')['key']);
    }

    public function testADescriptionIsOptional(): void
    {
        self::assertSame('', $this->createTask('Lunch with Eddie')['description']);
    }

    public function testKeysAreNeverReused(): void
    {
        // The prototype's "highest number + 1" would hand ZEN00002 out again (ADR-0006).
        $this->createTask('First');
        $this->createTask('Second');

        $this->assertStatus(204, $this->send('DELETE', '/api/tasks/ZEN00002'));
        $this->assertMatchesContract('DELETE', '/api/tasks/{key}');

        self::assertSame('ZEN00003', $this->createTask('Third')['key']);
    }

    public function testListsTheTasksInKeyOrder(): void
    {
        $this->createTask('First');
        $this->createTask('Second');

        $response = $this->send('GET', '/api/tasks');

        $this->assertStatus(200, $response);
        $this->assertMatchesContract('GET', '/api/tasks');
        $items = $this->json($response)['items'];
        self::assertIsArray($items);
        self::assertSame(['ZEN00001', 'ZEN00002'], array_column($items, 'key'));
    }

    public function testGetsATaskByKey(): void
    {
        $this->createTask('First', 'In full length.');

        $response = $this->send('GET', '/api/tasks/ZEN00001');

        $this->assertStatus(200, $response);
        $this->assertMatchesContract('GET', '/api/tasks/{key}');
        self::assertSame('In full length.', $this->json($response)['description']);
    }

    public function testCompletingChangesOnlyTheCompletedFlag(): void
    {
        $this->createTask('First', 'Keep me.');

        $response = $this->send('PATCH', '/api/tasks/ZEN00001', ['completed' => true]);

        $this->assertStatus(200, $response);
        $this->assertMatchesContract('PATCH', '/api/tasks/{key}');
        $task = $this->json($response);
        self::assertTrue($task['completed']);
        self::assertSame('First', $task['title']);
        self::assertSame('Keep me.', $task['description']);

        self::assertFalse($this->json($this->send('PATCH', '/api/tasks/ZEN00001', ['completed' => false]))['completed']);
    }

    public function testEditsTheTitleAndClearsTheDescription(): void
    {
        $this->createTask('First', 'Old text.');

        $task = $this->json($this->send('PATCH', '/api/tasks/ZEN00001', ['title' => 'Renamed', 'description' => '']));

        self::assertSame('Renamed', $task['title']);
        self::assertSame('', $task['description']);
        self::assertSame('Renamed', $this->json($this->send('GET', '/api/tasks/ZEN00001'))['title']);
    }

    public function testTrimsTitleAndDescription(): void
    {
        $task = $this->createTask("  Lunch with Eddie \n", '  Noon.  ');

        self::assertSame('Lunch with Eddie', $task['title']);
        self::assertSame('Noon.', $task['description']);
    }

    public function testRejectsABlankTitle(): void
    {
        $response = $this->send('POST', '/api/tasks', ['title' => '   ']);

        $this->assertStatus(422, $response);
        $this->assertMatchesContract('POST', '/api/tasks');
        $violations = $this->json($response)['violations'];
        self::assertIsArray($violations);
        self::assertSame(['title'], $this->paths($violations));
    }

    public function testRejectsTooLongFields(): void
    {
        $this->assertStatus(422, $this->send('POST', '/api/tasks', ['title' => str_repeat('a', 256)]));
        $this->assertStatus(422, $this->send('POST', '/api/tasks', ['title' => 'Ok', 'description' => str_repeat('a', 10001)]));
        $this->assertStatus(201, $this->send('POST', '/api/tasks', ['title' => str_repeat('a', 255), 'description' => str_repeat('a', 10000)]));
    }

    public function testRejectsAnUpdateWithoutKnownFields(): void
    {
        $this->createTask('First');

        $response = $this->send('PATCH', '/api/tasks/ZEN00001', ['complete' => true]);

        $this->assertStatus(422, $response);
        $this->assertMatchesContract('PATCH', '/api/tasks/{key}');
    }

    public function testRejectsInvalidValuesInAnUpdate(): void
    {
        $this->createTask('First');

        $response = $this->send('PATCH', '/api/tasks/ZEN00001', ['title' => null, 'completed' => 'yes']);

        $this->assertStatus(422, $response);
        $this->assertMatchesContract('PATCH', '/api/tasks/{key}');
        $violations = $this->json($response)['violations'];
        self::assertIsArray($violations);
        self::assertEqualsCanonicalizing(['title', 'completed'], $this->paths($violations));
        self::assertSame('First', $this->json($this->send('GET', '/api/tasks/ZEN00001'))['title']);
    }

    public function testAMalformedKeyIsNotFound(): void
    {
        $this->createTask('First');

        $this->assertStatus(404, $this->send('GET', '/api/tasks/ZEN1'));
        $this->assertMatchesContract('GET', '/api/tasks/{key}');
        $this->assertStatus(404, $this->send('GET', '/api/tasks/ZEN99999999999'));
    }

    /**
     * @param array<mixed> $violations
     *
     * @return list<mixed> the distinct fields that have violations
     */
    private function paths(array $violations): array
    {
        return array_values(array_unique(array_map(static fn (mixed $violation): mixed => \is_array($violation) ? ($violation['propertyPath'] ?? null) : null, $violations), \SORT_REGULAR));
    }
}
