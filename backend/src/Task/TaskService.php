<?php

declare(strict_types=1);

namespace App\Task;

use App\Dto\UpdateTaskRequest;
use App\Entity\Task;
use App\Entity\User;
use Doctrine\DBAL\LockMode;
use Doctrine\ORM\EntityManagerInterface;

/** The task use cases. The only place that writes tasks to the database. */
final readonly class TaskService
{
    public function __construct(private EntityManagerInterface $entityManager)
    {
    }

    /** Takes the owner's next number, safely under concurrent requests (ADR-0006). */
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

    public function change(Task $task, UpdateTaskRequest $changes): void
    {
        if (isset($changes->title)) {
            $task->rename($changes->title);
        }
        if (isset($changes->description)) {
            $task->describe($changes->description);
        }
        if (isset($changes->completed)) {
            $changes->completed ? $task->complete() : $task->reopen();
        }
        $this->entityManager->flush();
    }

    /** The owner's counter is untouched, so the key is never handed out again. */
    public function delete(Task $task): void
    {
        $this->entityManager->remove($task);
        $this->entityManager->flush();
    }
}
