<?php

declare(strict_types=1);

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

/** Body of POST /api/tasks (the contract's `TaskCreate`); both fields are trimmed. */
final readonly class CreateTaskRequest
{
    #[Assert\NotBlank]
    #[Assert\Length(max: 255)]
    public string $title;

    #[Assert\Length(max: 10000)]
    public string $description;

    public function __construct(string $title = '', string $description = '')
    {
        $this->title = trim($title);
        $this->description = trim($description);
    }
}
