<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Task;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * Every query takes the owner: a task of another user is never loaded, so it is reported exactly
 * like a missing one (404, ADR-0005).
 *
 * @extends ServiceEntityRepository<Task>
 */
final class TaskRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Task::class);
    }

    public function findOwned(User $owner, int $number): ?Task
    {
        return $this->findOneBy(['owner' => $owner, 'number' => $number]);
    }

    /** @return list<Task> oldest first */
    public function findAllOwned(User $owner): array
    {
        return $this->findBy(['owner' => $owner], ['number' => 'ASC']);
    }
}
