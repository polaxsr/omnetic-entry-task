<?php

declare(strict_types=1);

namespace App\Command;

use App\Task\TaskKeys;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;

/** Run by the entrypoint: building TaskKeys validates the key config before the server starts (ADR-0006). */
#[AsCommand('app:task-key:check', 'Validate the task key configuration')]
final readonly class CheckTaskKeyConfigCommand
{
    public function __construct(private TaskKeys $keys)
    {
    }

    public function __invoke(SymfonyStyle $io): int
    {
        $io->writeln(\sprintf('Task keys look like %s, %s, …', $this->keys->format(1), $this->keys->format(2)));

        return Command::SUCCESS;
    }
}
