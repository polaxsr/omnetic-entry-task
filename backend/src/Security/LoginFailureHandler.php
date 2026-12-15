<?php

declare(strict_types=1);

namespace App\Security;

use App\Http\Problem;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Core\Exception\TooManyLoginAttemptsAuthenticationException;
use Symfony\Component\Security\Http\Authentication\AuthenticationFailureHandlerInterface;

/**
 * json_login answers every failure with 401 {"error": …} by default, throttling included. The
 * contract wants Problem Details, and 429 with Retry-After when throttled.
 */
final readonly class LoginFailureHandler implements AuthenticationFailureHandlerInterface
{
    public function onAuthenticationFailure(Request $request, AuthenticationException $exception): Response
    {
        if ($exception instanceof TooManyLoginAttemptsAuthenticationException) {
            $minutes = $exception->getMessageData()['%minutes%'] ?? null;
            $minutes = \is_int($minutes) && $minutes > 0 ? $minutes : 1;

            return Problem::response(
                Response::HTTP_TOO_MANY_REQUESTS,
                \sprintf('Too many attempts. Try again in %d minute%s.', $minutes, 1 === $minutes ? '' : 's'),
                ['Retry-After' => (string) ($minutes * 60)],
            );
        }

        // The same answer for an unknown user and a wrong password.
        return Problem::response(Response::HTTP_UNAUTHORIZED, 'Invalid username or password.');
    }
}
