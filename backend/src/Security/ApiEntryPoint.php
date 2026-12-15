<?php

declare(strict_types=1);

namespace App\Security;

use App\Http\Problem;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Http\EntryPoint\AuthenticationEntryPointInterface;

/** A protected endpoint without a logged-in user: 401, so the frontend shows the login page. */
final readonly class ApiEntryPoint implements AuthenticationEntryPointInterface
{
    public function start(Request $request, ?AuthenticationException $authException = null): Response
    {
        return Problem::response(Response::HTTP_UNAUTHORIZED, 'Log in to continue.');
    }
}
