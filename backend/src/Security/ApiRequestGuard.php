<?php

declare(strict_types=1);

namespace App\Security;

use App\Http\Problem;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * The checks ADR-0005 places before authentication, in this order:
 *
 * 1. Logout only by POST (405): a link on another site would otherwise log the user out, as
 *    SameSite=Lax still sends the cookie on top-level GET navigation.
 * 2. Bodies only as application/json (415). This is the CSRF defence of login and register: a
 *    cross-site form can post JSON as text/plain. json_login accepts a body by its Content-Type
 *    or by the route's request format, so this check keeps the defence independent of both.
 * 3. On state-changing requests, except login and register: no session token is 401, a missing
 *    or wrong X-CSRF-Token header is 403.
 *
 * It runs after the session listener (128) and before the router (32) and the firewall (8), so
 * it also covers logout, which the firewall handles before any controller.
 */
final readonly class ApiRequestGuard implements EventSubscriberInterface
{
    public const string LOGIN = '/api/auth/login';
    public const string REGISTER = '/api/auth/register';
    public const string LOGOUT = '/api/auth/logout';

    private const array STATE_CHANGING = [Request::METHOD_POST, Request::METHOD_PUT, Request::METHOD_PATCH, Request::METHOD_DELETE];

    public function __construct(private ApiCsrfTokens $tokens)
    {
    }

    public static function getSubscribedEvents(): array
    {
        return [KernelEvents::REQUEST => ['onKernelRequest', 64]];
    }

    public function onKernelRequest(RequestEvent $event): void
    {
        $request = $event->getRequest();
        $path = self::path($request);
        if (!$event->isMainRequest() || !str_starts_with($path, '/api/')) {
            return;
        }

        $response = $this->check($request, $path);
        if (null !== $response) {
            $event->setResponse($response);
        }
    }

    /**
     * The path as the firewall, logout and the router match it: they decode it first, so
     * comparing the raw one would let "/api/auth/%6Cogout" past every check here.
     */
    public static function path(Request $request): string
    {
        return rawurldecode($request->getPathInfo());
    }

    private function check(Request $request, string $path): ?Response
    {
        $method = $request->getMethod();

        if (self::LOGOUT === $path && Request::METHOD_POST !== $method) {
            return Problem::response(Response::HTTP_METHOD_NOT_ALLOWED, 'Log out with POST.', ['Allow' => Request::METHOD_POST]);
        }

        if ('' !== $request->getContent() && 'json' !== $request->getContentTypeFormat()) {
            return Problem::response(Response::HTTP_UNSUPPORTED_MEDIA_TYPE, 'Send the request body as application/json.');
        }

        if (!\in_array($method, self::STATE_CHANGING, true) || self::LOGIN === $path || self::REGISTER === $path) {
            return null;
        }

        // hasPreviousSession() first: without a session cookie there is nothing to look up, and
        // looking would start a session for an anonymous request.
        if (!$request->hasPreviousSession() || !$this->tokens->sessionHasToken()) {
            return Problem::response(Response::HTTP_UNAUTHORIZED, 'Log in to continue.');
        }

        $token = $request->headers->get(ApiCsrfTokens::HEADER);
        if (null === $token || !$this->tokens->isValid($token)) {
            return Problem::response(Response::HTTP_FORBIDDEN, 'Invalid CSRF token.');
        }

        return null;
    }
}
