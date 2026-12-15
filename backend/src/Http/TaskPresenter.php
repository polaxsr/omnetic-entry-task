<?php

declare(strict_types=1);

namespace App\Http;

use App\Entity\Task;
use App\Service\TaskKeyFormat;

/** The contract's `Task` representation. */
final readonly class TaskPresenter
{
    public function __construct(private TaskKeyFormat $keys)
    {
    }

    public function url(Task $task): string
    {
        return '/api/tasks/'.$this->keys->format($task->getNumber());
    }

    /** @return array<string, string|bool> */
    public function present(Task $task): array
    {
        return [
            'key' => $this->keys->format($task->getNumber()),
            'title' => $task->getTitle(),
            'description' => $task->getDescription(),
            'completed' => $task->isCompleted(),
            'createdAt' => $task->getCreatedAt()->format(\DATE_ATOM),
            'updatedAt' => $task->getUpdatedAt()->format(\DATE_ATOM),
        ];
    }
}
