<?php

declare(strict_types=1);

namespace App\Controller\Auth;

use App\Entity\User;
use App\Security\SessionResponder;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

/** The current session; the frontend calls it on start and after a reload to get the token. */
#[Route('/api/auth/me', name: 'api_auth_me', methods: ['GET'])]
final readonly class MeController
{
    public function __construct(private SessionResponder $responder)
    {
    }

    public function __invoke(#[CurrentUser] User $user): Response
    {
        return $this->responder->respond($user);
    }
}
