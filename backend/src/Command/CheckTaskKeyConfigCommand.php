<?php

declare(strict_types=1);

namespace App\Command;

use App\Service\TaskKeyFormat;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;

/**
 * Run by the container entrypoint before the server starts, so an invalid TASK_KEY_PREFIX or
 * TASK_KEY_DIGITS stops the container instead of failing the first task request (ADR-0006).
 * Building TaskKeyFormat validates both.
 */
#[AsCommand('app:task-key:check', 'Validate the task key configuration')]
final readonly class CheckTaskKeyConfigCommand
{
    public function __construct(private TaskKeyFormat $keys)
    {
    }

    public function __invoke(SymfonyStyle $io): int
    {
        $io->writeln(\sprintf('Task keys look like %s, %s, …', $this->keys->format(1), $this->keys->format(2)));

        return Command::SUCCESS;
    }
}
