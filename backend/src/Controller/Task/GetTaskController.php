<?php

declare(strict_types=1);

namespace App\Controller\Task;

use App\Entity\Task;
use App\Http\TaskPresenter;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/tasks/{key}', name: 'api_tasks_get', methods: ['GET'])]
final readonly class GetTaskController
{
    public function __construct(private TaskPresenter $presenter)
    {
    }

    /** @param Task $task the current user's task, resolved by OwnedTaskResolver */
    public function __invoke(Task $task): JsonResponse
    {
        return new JsonResponse($this->presenter->present($task));
    }
}
