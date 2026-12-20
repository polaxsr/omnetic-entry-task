<?php

declare(strict_types=1);

namespace App\Security;

use App\Http\Problem;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;

/**
 * The checks ADR-0005 places before the firewall, which handles login and logout before any
 * controller: logout only by POST (405), JSON bodies only (415), changes only from our origin (403).
 */
final readonly class ApiRequestGuard implements EventSubscriberInterface
{
    public const string LOGOUT = '/api/auth/logout';

    private const string CSRF_TOKEN_ID = 'api'; // stateless, see csrf_protection.yaml

    public function __construct(private CsrfTokenManagerInterface $csrf)
    {
    }

    public static function getSubscribedEvents(): array
    {
        // After the session listener (128), before the router (32) and the firewall (8).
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

    /** Decoded like the firewall and router decode it, or "/api/auth/%6Cogout" would slip past. */
    public static function path(Request $request): string
    {
        return rawurldecode($request->getPathInfo());
    }

    private function check(Request $request, string $path): ?Response
    {
        if (self::LOGOUT === $path && !$request->isMethod(Request::METHOD_POST)) {
            return Problem::response(Response::HTTP_METHOD_NOT_ALLOWED, 'Log out with POST.', ['Allow' => Request::METHOD_POST]);
        }

        // A cross-site form can post JSON as text/plain; json_login would accept it (login CSRF).
        if ('' !== $request->getContent() && 'json' !== $request->getContentTypeFormat()) {
            return Problem::response(Response::HTTP_UNSUPPORTED_MEDIA_TYPE, 'Send the request body as application/json.');
        }

        if (!$request->isMethodSafe() && !$this->csrf->isTokenValid($this->csrf->getToken(self::CSRF_TOKEN_ID))) {
            return Problem::response(Response::HTTP_FORBIDDEN, 'Send changes from the app’s own pages.');
        }

        return null;
    }
}
