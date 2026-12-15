<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\UserRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\UserInterface;

/**
 * An account. The username is kept as typed for display; the canonical (lowercased) form is
 * what makes it unique and what the user logs in with (ADR-0005).
 */
#[ORM\Entity(repositoryClass: UserRepository::class)]
#[ORM\Table(name: 'users')]
#[ORM\UniqueConstraint(name: 'uniq_users_username_canonical', columns: ['username_canonical'])]
class User implements UserInterface, PasswordAuthenticatedUserInterface
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 32)]
    private string $usernameCanonical;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    /** The number of the user's latest task; never decremented, so keys are never reused (ADR-0006). */
    #[ORM\Column(options: ['default' => 0])]
    private int $lastTaskNumber = 0;

    public function __construct(
        #[ORM\Column(length: 32)]
        private string $username,
        #[ORM\Column]
        private string $password,
    ) {
        $this->usernameCanonical = self::canonicalize($username);
        $this->createdAt = new \DateTimeImmutable();
    }

    public static function canonicalize(string $username): string
    {
        return mb_strtolower($username);
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getUsername(): string
    {
        return $this->username;
    }

    /** @return non-empty-string */
    public function getUserIdentifier(): string
    {
        if ('' === $this->usernameCanonical) {
            throw new \LogicException('A user always has a username.');
        }

        return $this->usernameCanonical;
    }

    public function getPassword(): string
    {
        return $this->password;
    }

    public function setPassword(string $hashedPassword): void
    {
        $this->password = $hashedPassword;
    }

    public function getRoles(): array
    {
        return ['ROLE_USER'];
    }

    /**
     * Hands out the next task number. Call it only on a row locked for update in the creating
     * transaction (TaskCreator), or two requests can get the same number.
     */
    public function takeNextTaskNumber(): int
    {
        return ++$this->lastTaskNumber;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }
}
