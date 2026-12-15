<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\User;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\Security\Http\Event\LoginSuccessEvent;

/**
 * Answers a successful login with the session (user and CSRF token).
 *
 * Not a json_login success_handler: Symfony calls that before LoginSuccessEvent, and on that event
 * SessionStrategyListener (priority 0) rotates the session id and clears every CSRF token, when
 * the request already had a session and a different user logs in. A token issued in the handler
 * would then be dead on arrival, so this runs after it. LoginTest covers the case.
 */
final readonly class LoginResponseSubscriber implements EventSubscriberInterface
{
    public function __construct(private SessionResponder $responder)
    {
    }

    public static function getSubscribedEvents(): array
    {
        return [LoginSuccessEvent::class => ['onLoginSuccess', -64]];
    }

    public function onLoginSuccess(LoginSuccessEvent $event): void
    {
        $user = $event->getUser();
        if ($user instanceof User) {
            $event->setResponse($this->responder->respond($user));
        }
    }
}
