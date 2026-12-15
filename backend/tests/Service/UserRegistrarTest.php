<?php

declare(strict_types=1);

namespace App\Tests\Service;

use App\Service\UsernameTakenException;
use App\Service\UserRegistrar;
use Doctrine\DBAL\Connection;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Events;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;

final class UserRegistrarTest extends KernelTestCase
{
    /**
     * Two registrations of the same name can both pass the "does it exist?" check. Simulate the
     * other request inserting between that check and our flush: the unique index must turn it
     * into UsernameTakenException (409), never a database error (500).
     */
    public function testALostRaceIsReportedAsATakenUsername(): void
    {
        $entityManager = self::getContainer()->get(EntityManagerInterface::class);
        $entityManager->getEventManager()->addEventListener(Events::preFlush, new class($entityManager->getConnection()) {
            public function __construct(private readonly Connection $connection)
            {
            }

            public function preFlush(): void
            {
                $this->connection->executeStatement(
                    "INSERT INTO users (username, username_canonical, password, created_at) VALUES ('anette', 'anette', 'x', NOW())",
                );
            }
        });

        $this->expectException(UsernameTakenException::class);

        self::getContainer()->get(UserRegistrar::class)->register('Anette', 'correct horse battery');
    }
}
