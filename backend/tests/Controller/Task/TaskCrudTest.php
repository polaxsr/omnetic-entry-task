<?php

declare(strict_types=1);

namespace App\Tests\Controller\Task;

use PHPUnit\Framework\Attributes\DataProvider;

final class TaskCrudTest extends TaskTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->actAsNewUser('Anette');
    }

    public function testCreatesIncompleteTasksWithSequentialKeys(): void
    {
        $response = $this->request('POST', '/api/tasks', ['title' => 'Meeting with the contributors', 'description' => 'Agree on the outline.']);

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

        $this->assertStatus(204, $this->request('DELETE', '/api/tasks/ZEN00002'));
        $this->assertMatchesContract('DELETE', '/api/tasks/{key}');

        self::assertSame('ZEN00003', $this->createTask('Third')['key']);
    }

    public function testListsTheTasksInKeyOrder(): void
    {
        $this->createTask('First');
        $this->createTask('Second');

        $response = $this->request('GET', '/api/tasks');

        $this->assertStatus(200, $response);
        $this->assertMatchesContract('GET', '/api/tasks');
        $items = $this->json($response)['items'];
        self::assertIsArray($items);
        self::assertSame(['ZEN00001', 'ZEN00002'], array_column($items, 'key'));
    }

    public function testGetsATaskByKey(): void
    {
        $this->createTask('First', 'In full length.');

        $response = $this->request('GET', '/api/tasks/ZEN00001');

        $this->assertStatus(200, $response);
        $this->assertMatchesContract('GET', '/api/tasks/{key}');
        self::assertSame('In full length.', $this->json($response)['description']);
    }

    public function testCompletingChangesOnlyTheCompletedFlag(): void
    {
        $this->createTask('First', 'Keep me.');

        $response = $this->request('PATCH', '/api/tasks/ZEN00001', ['completed' => true]);

        $this->assertStatus(200, $response);
        $this->assertMatchesContract('PATCH', '/api/tasks/{key}');
        $task = $this->json($response);
        self::assertTrue($task['completed']);
        self::assertSame('First', $task['title']);
        self::assertSame('Keep me.', $task['description']);

        self::assertFalse($this->json($this->request('PATCH', '/api/tasks/ZEN00001', ['completed' => false]))['completed']);
    }

    public function testEditsTheTitleAndClearsTheDescription(): void
    {
        $this->createTask('First', 'Old text.');

        $task = $this->json($this->request('PATCH', '/api/tasks/ZEN00001', ['title' => 'Renamed', 'description' => '']));

        self::assertSame('Renamed', $task['title']);
        self::assertSame('', $task['description']);
        self::assertSame('Renamed', $this->json($this->request('GET', '/api/tasks/ZEN00001'))['title']);
    }

    public function testTrimsTitleAndDescription(): void
    {
        $task = $this->createTask("  Lunch with Eddie \n", '  Noon.  ');

        self::assertSame('Lunch with Eddie', $task['title']);
        self::assertSame('Noon.', $task['description']);
    }

    public function testRejectsABlankTitle(): void
    {
        $response = $this->request('POST', '/api/tasks', ['title' => '   ']);

        $this->assertStatus(422, $response);
        $this->assertMatchesContract('POST', '/api/tasks');
        $violations = $this->json($response)['violations'];
        self::assertIsArray($violations);
        self::assertSame(['title'], $this->paths($violations));
    }

    public function testRejectsTooLongFields(): void
    {
        $this->assertStatus(422, $this->request('POST', '/api/tasks', ['title' => str_repeat('a', 256)]));
        $this->assertStatus(422, $this->request('POST', '/api/tasks', ['title' => 'Ok', 'description' => str_repeat('a', 10001)]));
        $this->assertStatus(201, $this->request('POST', '/api/tasks', ['title' => str_repeat('a', 255), 'description' => str_repeat('a', 10000)]));
    }

    public function testRejectsAnUpdateWithoutKnownFields(): void
    {
        $this->createTask('First');

        $response = $this->request('PATCH', '/api/tasks/ZEN00001', ['complete' => true]);

        $this->assertStatus(422, $response);
        $this->assertMatchesContract('PATCH', '/api/tasks/{key}');
    }

    /** @return iterable<string, array{string, list<string>}> a raw JSON body and the violation paths */
    public static function bodiesThatAreNotAChange(): iterable
    {
        yield 'a string' => ['"x"', ['']];
        yield 'null' => ['null', ['']];
        yield 'an empty list' => ['[]', ['']];
        yield 'an empty object' => ['{}', ['']];
        // Type errors are reported before the other rules run, so the blank title is not listed.
        yield 'a blank title next to a wrong type' => ['{"title": "   ", "completed": "yes"}', ['completed']];
    }

    /** @param list<string> $paths */
    #[DataProvider('bodiesThatAreNotAChange')]
    public function testRejectsBodiesThatAreNotAChange(string $body, array $paths): void
    {
        $this->createTask('First');

        $response = $this->request('PATCH', '/api/tasks/ZEN00001', $body);

        $this->assertStatus(422, $response);
        $this->assertMatchesContract('PATCH', '/api/tasks/{key}');
        $violations = $this->json($response)['violations'];
        self::assertIsArray($violations);
        self::assertSame($paths, $this->paths($violations));
    }

    public function testRejectsInvalidValuesInAnUpdate(): void
    {
        $this->createTask('First');

        $response = $this->request('PATCH', '/api/tasks/ZEN00001', ['title' => null, 'completed' => 'yes']);

        $this->assertStatus(422, $response);
        $this->assertMatchesContract('PATCH', '/api/tasks/{key}');
        $violations = $this->json($response)['violations'];
        self::assertIsArray($violations);
        self::assertEqualsCanonicalizing(['title', 'completed'], $this->paths($violations));
        self::assertSame('First', $this->json($this->request('GET', '/api/tasks/ZEN00001'))['title']);
    }

    public function testAPatchToAMissingTaskIsNotFoundBeforeTheBodyIsChecked(): void
    {
        // ADR-0005: for PATCH, 404 comes before 400/422; there is nothing to validate a change for.
        $this->assertStatus(404, $this->request('PATCH', '/api/tasks/ZEN00099', ['title' => '']));
        $this->assertMatchesContract('PATCH', '/api/tasks/{key}');
        $this->assertStatus(404, $this->request('PATCH', '/api/tasks/ZEN00099', '{not json'));
    }

    public function testRejectsInvalidJsonInAnUpdate(): void
    {
        $this->createTask('First');

        $this->assertStatus(400, $this->request('PATCH', '/api/tasks/ZEN00001', '{not json'));
        $this->assertMatchesContract('PATCH', '/api/tasks/{key}');
    }

    public function testUpdatesOnlyTheDescription(): void
    {
        $this->createTask('First', 'Old.');

        $task = $this->json($this->request('PATCH', '/api/tasks/ZEN00001', ['description' => '  New.  ']));

        self::assertSame('First', $task['title']);
        self::assertSame('New.', $task['description']);
        self::assertFalse($task['completed']);
    }

    public function testAnUpdateTrimsAndLimitsLikeCreate(): void
    {
        $this->createTask('First');

        self::assertSame('Renamed', $this->json($this->request('PATCH', '/api/tasks/ZEN00001', ['title' => "  Renamed\n"]))['title']);
        $this->assertStatus(422, $this->request('PATCH', '/api/tasks/ZEN00001', ['title' => '   ']));
        $this->assertStatus(422, $this->request('PATCH', '/api/tasks/ZEN00001', ['title' => str_repeat('a', 256)]));
        $this->assertStatus(422, $this->request('PATCH', '/api/tasks/ZEN00001', ['description' => str_repeat('a', 10001)]));
        $this->assertStatus(200, $this->request('PATCH', '/api/tasks/ZEN00001', ['title' => str_repeat('é', 255), 'description' => str_repeat('é', 10000)]));
    }

    public function testLimitsCountCharactersNotBytes(): void
    {
        $this->assertStatus(201, $this->request('POST', '/api/tasks', ['title' => str_repeat('é', 255), 'description' => str_repeat('é', 10000)]));
        $this->assertStatus(422, $this->request('POST', '/api/tasks', ['title' => str_repeat('é', 256)]));
    }

    public function testAnUpdateMovesUpdatedAtButNotCreatedAt(): void
    {
        $created = $this->createTask('First');
        sleep(1); // timestamps have whole seconds

        $updated = $this->json($this->request('PATCH', '/api/tasks/ZEN00001', ['completed' => true]));

        self::assertSame($created['createdAt'], $updated['createdAt']);
        self::assertIsString($created['updatedAt']);
        self::assertIsString($updated['updatedAt']);
        self::assertGreaterThan(new \DateTimeImmutable($created['updatedAt']), new \DateTimeImmutable($updated['updatedAt']));
    }

    public function testTrimsUnicodeWhitespace(): void
    {
        self::assertSame('Hi', $this->createTask("\u{2003}Hi\u{00A0}")['title']);
        $this->assertStatus(422, $this->request('POST', '/api/tasks', ['title' => "\u{00A0}"]));
    }

    public function testRejectsControlCharacters(): void
    {
        // PostgreSQL would silently cut a text off at a NUL byte.
        $this->assertStatus(422, $this->request('POST', '/api/tasks', ['title' => "a\u{0000}b"]));
        $this->assertMatchesContract('POST', '/api/tasks');
        $this->assertStatus(422, $this->request('POST', '/api/tasks', ['title' => 'Ok', 'description' => "a\u{0007}b"]));

        $this->createTask('First');
        $this->assertStatus(422, $this->request('PATCH', '/api/tasks/ZEN00001', ['title' => "a\u{0000}b"]));

        // Line breaks and tabs are ordinary text in a description.
        self::assertSame("Line one\n\tLine two", $this->createTask('Second', "Line one\n\tLine two")['description']);
    }

    public function testAMalformedKeyIsNotFound(): void
    {
        $this->createTask('First');

        $this->assertStatus(404, $this->request('GET', '/api/tasks/ZEN1'));
        $this->assertMatchesContract('GET', '/api/tasks/{key}');
        $this->assertStatus(404, $this->request('GET', '/api/tasks/ZEN99999999999'));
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
