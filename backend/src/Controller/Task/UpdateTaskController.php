<?php

declare(strict_types=1);

namespace App\Controller\Task;

use App\Dto\UpdateTaskRequest;
use App\Entity\Task;
use App\Http\TaskPresenter;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Validator\Exception\ValidationFailedException;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api/tasks/{key}', name: 'api_tasks_update', methods: ['PATCH'])]
final readonly class UpdateTaskController
{
    public function __construct(
        private ValidatorInterface $validator,
        private EntityManagerInterface $entityManager,
        private TaskPresenter $presenter,
    ) {
    }

    /** @param Task $task the current user's task, resolved by OwnedTaskResolver */
    public function __invoke(Task $task, Request $request): JsonResponse
    {
        $data = $request->toArray(); // invalid JSON is a 400
        $violations = $this->validator->validate($data, UpdateTaskRequest::constraints());
        if (\count($violations) > 0) {
            throw new UnprocessableEntityHttpException('The request contains invalid fields.', new ValidationFailedException($data, $violations));
        }

        $update = UpdateTaskRequest::fromValidData($data);
        $task->update($update->title, $update->description, $update->completed);
        $this->entityManager->flush();

        return new JsonResponse($this->presenter->present($task));
    }
}
