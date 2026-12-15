<?php

declare(strict_types=1);

namespace App\Controller\Task;

use App\Entity\Task;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/** Deletes for good. The owner's counter is untouched, so the key is never handed out again. */
#[Route('/api/tasks/{key}', name: 'api_tasks_delete', methods: ['DELETE'])]
final readonly class DeleteTaskController
{
    public function __construct(private EntityManagerInterface $entityManager)
    {
    }

    /** @param Task $task the current user's task, resolved by OwnedTaskResolver */
    public function __invoke(Task $task): Response
    {
        $this->entityManager->remove($task);
        $this->entityManager->flush();

        return new Response(null, Response::HTTP_NO_CONTENT);
    }
}
