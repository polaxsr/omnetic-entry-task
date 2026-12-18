<?php

declare(strict_types=1);

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Context\ExecutionContextInterface;

/**
 * Body of PATCH /api/tasks/{key} (the contract's `TaskUpdate`). A field absent from the body
 * leaves its property uninitialized (isset() is false); null or a wrong type is a 422.
 */
final class UpdateTaskRequest
{
    #[Assert\NotBlank(allowNull: true)]
    #[Assert\Length(max: 255)]
    #[Assert\Regex(pattern: Text::NO_CONTROL_CHARACTERS, message: 'Remove control characters.')]
    public string $title {
        set => Text::trim($value);
    }

    #[Assert\Length(max: 10000)]
    #[Assert\Regex(pattern: Text::NO_CONTROL_CHARACTERS, message: 'Remove control characters.')]
    public string $description {
        set => Text::trim($value);
    }

    public bool $completed;

    #[Assert\Callback]
    public function validateNotEmpty(ExecutionContextInterface $context): void
    {
        if (!isset($this->title) && !isset($this->description) && !isset($this->completed)) {
            $context->buildViolation('Send at least one of: title, description, completed.')->addViolation();
        }
    }
}
