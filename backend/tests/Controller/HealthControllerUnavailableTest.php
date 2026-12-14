<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Controller\HealthController;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Exception as DbalException;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Response;

final class HealthControllerUnavailableTest extends TestCase
{
    public function testReportsDegradedWhenTheDatabaseIsUnreachable(): void
    {
        $connection = $this->createStub(Connection::class);
        $connection->method('executeQuery')->willThrowException(
            new class('Connection refused') extends \RuntimeException implements DbalException {},
        );

        $response = (new HealthController($connection))();

        self::assertSame(Response::HTTP_SERVICE_UNAVAILABLE, $response->getStatusCode());
        self::assertJsonStringEqualsJsonString(
            '{"status": "degraded", "database": "unavailable"}',
            (string) $response->getContent(),
        );
    }
}
