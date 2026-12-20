<?php

declare(strict_types=1);

namespace App\Controller\Auth;

use App\Entity\User;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

/** The logged-in user; the frontend calls it on start and after a reload. */
#[Route('/api/auth/me', name: 'api_auth_me', methods: ['GET'])]
final readonly class MeController
{
    public function __invoke(#[CurrentUser] User $user): Response
    {
        return new JsonResponse(['user' => ['username' => $user->getUsername()]]);
    }
}
