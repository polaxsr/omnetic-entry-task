<?php

declare(strict_types=1);

namespace App\Controller\Task;

use App\Entity\Task;
use App\Task\TaskService;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/tasks/{key}', name: 'api_tasks_delete', methods: ['DELETE'])]
final readonly class DeleteTaskController
{
    public function __construct(private TaskService $tasks)
    {
    }

    /** @param Task $task the current user's task, resolved by OwnedTaskResolver */
    public function __invoke(Task $task): void
    {
        $this->tasks->delete($task); // a void controller answers 204 (Symfony 8.2)
    }
}
