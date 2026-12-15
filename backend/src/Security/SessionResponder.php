<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\User;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

/** The `Session` body of the contract: the user and the session's CSRF token. */
final readonly class SessionResponder
{
    public function __construct(private ApiCsrfTokens $tokens)
    {
    }

    public function respond(User $user, int $status = Response::HTTP_OK): JsonResponse
    {
        return new JsonResponse([
            'user' => ['username' => $user->getUsername()],
            'csrfToken' => $this->tokens->issue(),
        ], $status);
    }
}
