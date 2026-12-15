<?php

declare(strict_types=1);

namespace App\Tests\Command;

use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Tester\CommandTester;

final class CheckTaskKeyConfigCommandTest extends KernelTestCase
{
    public function testShowsTheKeysTheConfigurationProduces(): void
    {
        $tester = new CommandTester(new Application(self::bootKernel())->find('app:task-key:check'));

        self::assertSame(0, $tester->execute([]));
        self::assertStringContainsString('ZEN00001', $tester->getDisplay());
    }
}
