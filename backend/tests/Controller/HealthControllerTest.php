<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Tests\ApiTestCase;

final class HealthControllerTest extends ApiTestCase
{
    public function testReportsOkWhenTheDatabaseIsReachable(): void
    {
        $response = $this->request('GET', '/api/health');

        $this->assertStatus(200, $response);
        self::assertSame(['status' => 'ok', 'database' => 'ok'], $this->json($response));
        $this->assertMatchesContract('GET', '/api/health');
    }
}
