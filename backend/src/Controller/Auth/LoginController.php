<?php

declare(strict_types=1);

namespace App\Controller\Auth;

use App\Entity\User;
use App\Http\Problem;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

/** json_login (security.yaml) authenticates first; a body it did not take has no user here. */
#[Route('/api/auth/login', name: 'api_auth_login', methods: ['POST'])]
final readonly class LoginController
{
    public function __invoke(#[CurrentUser] ?User $user): Response
    {
        if (null === $user) {
            return Problem::response(Response::HTTP_BAD_REQUEST, 'Send username and password as JSON.');
        }

        return new JsonResponse(['user' => ['username' => $user->getUsername()]]);
    }
}
