<?php

declare(strict_types=1);

namespace App\Controller\Auth;

use App\Dto\RegisterRequest;
use App\Http\Problem;
use App\Service\UsernameTakenException;
use App\Service\UserRegistrar;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\HttpKernel\Attribute\RateLimit;
use Symfony\Component\Routing\Attribute\Route;

/** Creates the account and logs the user in (ADR-0005). */
#[Route('/api/auth/register', name: 'api_auth_register', methods: ['POST'])]
final readonly class RegisterController
{
    public function __construct(
        private UserRegistrar $registrar,
        private Security $security,
    ) {
    }

    // Limited per client IP, which also slows down probing which usernames exist (409).
    #[RateLimit('register')]
    public function __invoke(#[MapRequestPayload(acceptFormat: 'json')] RegisterRequest $request): Response
    {
        try {
            $user = $this->registrar->register($request->username, $request->password);
        } catch (UsernameTakenException $exception) {
            return Problem::response(Response::HTTP_CONFLICT, $exception->getMessage());
        }

        // Starts the session like json_login does, with a new session id.
        $this->security->login($user);

        return new JsonResponse(['user' => ['username' => $user->getUsername()]], Response::HTTP_CREATED);
    }
}
