<?php

declare(strict_types=1);

namespace App\Dto;

use Symfony\Component\Validator\Constraint;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Context\ExecutionContextInterface;

/**
 * Body of PATCH /api/tasks/{key} (the contract's `TaskUpdate`). Validated as a raw array, because
 * a partial update must tell a missing field ("leave it") from an explicit null (invalid), and an
 * object with defaults cannot.
 */
final readonly class UpdateTaskRequest
{
    private const array FIELDS = ['title', 'description', 'completed'];

    private function __construct(
        public ?string $title,
        public ?string $description,
        public ?bool $completed,
    ) {
    }

    /** @return list<Constraint> */
    public static function constraints(): array
    {
        return [
            new Assert\Collection(
                fields: [
                    'title' => new Assert\Optional(new Assert\Sequentially([
                        new Assert\NotNull(),
                        new Assert\Type('string'),
                        new Assert\NotBlank(normalizer: Text::trim(...)),
                        new Assert\Length(max: 255, normalizer: Text::trim(...)),
                        new Assert\Regex(pattern: Text::NO_CONTROL_CHARACTERS, message: 'Remove control characters.'),
                    ])),
                    'description' => new Assert\Optional(new Assert\Sequentially([
                        new Assert\NotNull(),
                        new Assert\Type('string'),
                        new Assert\Length(max: 10000, normalizer: Text::trim(...)),
                        new Assert\Regex(pattern: Text::NO_CONTROL_CHARACTERS, message: 'Remove control characters.'),
                    ])),
                    'completed' => new Assert\Optional(new Assert\Sequentially([
                        new Assert\NotNull(),
                        new Assert\Type('bool'),
                    ])),
                ],
                allowExtraFields: true,
            ),
            new Assert\Callback(static function (mixed $data, ExecutionContextInterface $context): void {
                if (\is_array($data) && [] === array_intersect(self::FIELDS, array_keys($data))) {
                    $context->buildViolation('Send at least one of: title, description, completed.')->addViolation();
                }
            }),
        ];
    }

    /** @param array<mixed> $data a body that passed constraints() */
    public static function fromValidData(array $data): self
    {
        $title = $data['title'] ?? null;
        $description = $data['description'] ?? null;
        $completed = $data['completed'] ?? null;

        return new self(
            \is_string($title) ? Text::trim($title) : null,
            \is_string($description) ? Text::trim($description) : null,
            \is_bool($completed) ? $completed : null,
        );
    }
}
