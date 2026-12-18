<?php

declare(strict_types=1);

namespace App\Tests\Entity;

use App\Entity\Task;
use App\Entity\User;
use PHPUnit\Framework\TestCase;

final class TaskTest extends TestCase
{
    public function testRenamesAndDescribes(): void
    {
        $task = $this->task();

        $task->rename('Renamed');
        $task->describe('Details');

        self::assertSame('Renamed', $task->getTitle());
        self::assertSame('Details', $task->getDescription());
    }

    public function testCompletesAndReopens(): void
    {
        $task = $this->task();

        $task->complete();
        self::assertTrue($task->isCompleted());

        $task->reopen();
        self::assertFalse($task->isCompleted());
    }

    public function testEveryChangeMovesUpdatedAt(): void
    {
        $changes = [
            'rename' => static fn (Task $task) => $task->rename('x'),
            'describe' => static fn (Task $task) => $task->describe('x'),
            'complete' => static fn (Task $task) => $task->complete(),
            'reopen' => static fn (Task $task) => $task->reopen(),
        ];
        foreach ($changes as $name => $change) {
            $task = $this->task();
            $before = $task->getUpdatedAt();
            usleep(1);

            $change($task);

            self::assertGreaterThan($before, $task->getUpdatedAt(), $name);
            self::assertSame($before, $task->getCreatedAt(), $name);
        }
    }

    private function task(): Task
    {
        return new Task(new User('anette', 'hash'), 1, 'First');
    }
}
