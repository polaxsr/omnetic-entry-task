<?php

declare(strict_types=1);

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

/** Body of POST /api/auth/register (the contract's `Credentials`). */
final readonly class RegisterRequest
{
    public function __construct(
        #[Assert\NotBlank]
        #[Assert\Length(min: 3, max: 32)]
        #[Assert\Regex(pattern: '/^[A-Za-z0-9_.-]+$/', message: 'Use only letters, digits, "_", "." and "-".')]
        public string $username = '',
        // The upper limit stops hashing huge inputs; 4096 is Symfony's own maximum.
        #[Assert\NotBlank]
        #[Assert\Length(min: 8, max: 4096)]
        public string $password = '',
    ) {
    }
}
