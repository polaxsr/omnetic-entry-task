<?php

declare(strict_types=1);

namespace App\Controller\Task;

use App\Entity\User;
use App\Http\TaskPresenter;
use App\Repository\TaskRepository;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/tasks', name: 'api_tasks_list', methods: ['GET'])]
final readonly class ListTasksController
{
    public function __construct(
        private TaskRepository $tasks,
        private TaskPresenter $presenter,
    ) {
    }

    public function __invoke(#[CurrentUser] User $user): JsonResponse
    {
        return new JsonResponse(['items' => array_map($this->presenter->present(...), $this->tasks->findAllOwned($user))]);
    }
}
