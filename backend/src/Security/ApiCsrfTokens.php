<?php

declare(strict_types=1);

namespace App\Security;

use Symfony\Component\Security\Csrf\CsrfToken;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;
use Symfony\Component\Security\Csrf\TokenStorage\TokenStorageInterface;

/**
 * The session's CSRF token for the API (ADR-0005): handed out by register, login and /me, and
 * expected back in the X-CSRF-Token header.
 */
final readonly class ApiCsrfTokens
{
    public const string HEADER = 'X-CSRF-Token';
    private const string ID = 'api';

    public function __construct(
        private CsrfTokenManagerInterface $manager,
        private TokenStorageInterface $storage,
    ) {
    }

    /** Returns the session's token, creating it if needed. Call only inside a session. */
    public function issue(): string
    {
        return $this->manager->getToken(self::ID)->getValue();
    }

    /** Whether the current session holds a token, that is, whether it is a logged-in session. */
    public function sessionHasToken(): bool
    {
        return $this->storage->hasToken(self::ID);
    }

    public function isValid(string $value): bool
    {
        return $this->manager->isTokenValid(new CsrfToken(self::ID, $value));
    }
}
