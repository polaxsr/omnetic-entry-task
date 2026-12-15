<?php

declare(strict_types=1);

namespace App\Controller\Task;

use App\Dto\CreateTaskRequest;
use App\Entity\User;
use App\Http\TaskPresenter;
use App\Service\TaskCreator;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/tasks', name: 'api_tasks_create', methods: ['POST'])]
final readonly class CreateTaskController
{
    public function __construct(
        private TaskCreator $creator,
        private TaskPresenter $presenter,
    ) {
    }

    public function __invoke(
        #[CurrentUser] User $user,
        #[MapRequestPayload(acceptFormat: 'json')] CreateTaskRequest $request,
    ): JsonResponse {
        $task = $this->creator->create($user, $request->title, $request->description);

        return new JsonResponse($this->presenter->present($task), Response::HTTP_CREATED, ['Location' => $this->presenter->url($task)]);
    }
}
