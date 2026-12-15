<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use App\Http\Problem;
use App\Security\ApiRequestGuard;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\Routing\Exception\ExceptionInterface as RoutingException;
use Symfony\Component\Validator\Exception\ValidationFailedException;

/**
 * Turns every error under /api/ into RFC 9457 Problem Details (ADR-0005). Validation failures of
 * #[MapRequestPayload] become 422 with one "violations" entry per invalid field.
 *
 * Runs after the security exception listener (priority 1), which has already turned
 * authentication errors into the entry point's 401.
 */
final readonly class ApiExceptionSubscriber implements EventSubscriberInterface
{
    public function __construct(
        #[Autowire('%kernel.debug%')]
        private bool $debug,
    ) {
    }

    public static function getSubscribedEvents(): array
    {
        return [KernelEvents::EXCEPTION => ['onKernelException', -64]];
    }

    public function onKernelException(ExceptionEvent $event): void
    {
        if (!str_starts_with(ApiRequestGuard::path($event->getRequest()), '/api/')) {
            return;
        }

        $exception = $event->getThrowable();
        if (!$exception instanceof HttpExceptionInterface) {
            // In development keep Symfony's error page with the stack trace.
            if (!$this->debug) {
                $event->setResponse(Problem::response(Response::HTTP_INTERNAL_SERVER_ERROR));
            }

            return;
        }

        $status = $exception->getStatusCode();
        $headers = $exception->getHeaders(); // e.g. Retry-After on 429, Allow on 405

        $validation = $exception->getPrevious();
        if ($validation instanceof ValidationFailedException) {
            $violations = [];
            foreach ($validation->getViolations() as $violation) {
                // "[title]" (a validated array) and "title" (a validated object) are the same field.
                $path = ltrim((string) preg_replace('/\[([^\]]*)\]/', '.$1', $violation->getPropertyPath()), '.');
                $violations[] = ['propertyPath' => $path, 'title' => (string) $violation->getMessage()];
            }
            $event->setResponse(Problem::response($status, 'The request contains invalid fields.', $headers, ['violations' => $violations]));

            return;
        }

        // Our own client errors carry messages written for clients. The router's repeat the
        // request URL, Host header included, and server errors may reveal internals.
        $detail = match (true) {
            $exception->getPrevious() instanceof RoutingException => Response::HTTP_METHOD_NOT_ALLOWED === $status ? 'This endpoint does not support the method.' : 'No such endpoint.',
            $status < 500 => $exception->getMessage(),
            default => null,
        };
        $event->setResponse(Problem::response($status, $detail, $headers));
    }
}
