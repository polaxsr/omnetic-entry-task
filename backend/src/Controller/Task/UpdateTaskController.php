<?php

declare(strict_types=1);

namespace App\Controller\Task;

use App\Dto\UpdateTaskRequest;
use App\Entity\Task;
use App\Http\TaskPresenter;
use App\Task\TaskService;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/tasks/{key}', name: 'api_tasks_update', methods: ['PATCH'])]
final readonly class UpdateTaskController
{
    public function __construct(
        private TaskService $tasks,
        private TaskPresenter $presenter,
    ) {
    }

    /** @param Task $task the current user's task, resolved by OwnedTaskResolver */
    public function __invoke(Task $task, #[MapRequestPayload(acceptFormat: 'json')] UpdateTaskRequest $changes): JsonResponse
    {
        $this->tasks->change($task, $changes);

        return new JsonResponse($this->presenter->present($task));
    }
}
