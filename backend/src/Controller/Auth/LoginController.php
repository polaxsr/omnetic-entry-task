<?php

declare(strict_types=1);

namespace App\Controller\Auth;

use App\Http\Problem;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/**
 * json_login (security.yaml) answers login requests before any controller runs. This one is
 * reached only by a request json_login does not take: one without a JSON body.
 */
#[Route('/api/auth/login', name: 'api_auth_login', methods: ['POST'])]
final readonly class LoginController
{
    public function __invoke(): Response
    {
        return Problem::response(Response::HTTP_BAD_REQUEST, 'Send username and password as JSON.');
    }
}
