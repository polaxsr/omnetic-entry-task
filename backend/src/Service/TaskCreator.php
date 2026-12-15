<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Task;
use App\Entity\User;
use Doctrine\DBAL\LockMode;
use Doctrine\ORM\EntityManagerInterface;

/** Creates a task with the owner's next key, safely under concurrent requests (ADR-0006). */
final readonly class TaskCreator
{
    public function __construct(private EntityManagerInterface $entityManager)
    {
    }

    public function create(User $owner, string $title, string $description): Task
    {
        return $this->entityManager->wrapInTransaction(function () use ($owner, $title, $description): Task {
            // SELECT … FOR UPDATE that also reloads the counter. Not lock(): it would take the
            // row lock but keep the stale counter the firewall loaded at the start of the request.
            $this->entityManager->refresh($owner, LockMode::PESSIMISTIC_WRITE);

            $task = new Task($owner, $owner->takeNextTaskNumber(), $title, $description);
            $this->entityManager->persist($task);

            return $task; // wrapInTransaction flushes and commits, which releases the lock.
        });
    }
}
