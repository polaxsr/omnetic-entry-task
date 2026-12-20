<?php

declare(strict_types=1);

namespace App\Security;

use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Http\Event\LogoutEvent;

/** Answers logout with 204. It runs before DefaultLogoutListener (64), which would redirect. */
final readonly class LogoutResponseSubscriber implements EventSubscriberInterface
{
    public static function getSubscribedEvents(): array
    {
        return [LogoutEvent::class => ['onLogout', 128]];
    }

    public function onLogout(LogoutEvent $event): void
    {
        // SameOriginCsrfListener would store its check in the fresh session and keep it alive.
        // The attribute is named after csrf_protection.cookie_name (csrf_protection.yaml).
        $event->getRequest()->attributes->remove('csrf-token');
        $event->setResponse(new Response(null, Response::HTTP_NO_CONTENT));
    }
}
