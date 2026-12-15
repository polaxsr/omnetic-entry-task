<?php

declare(strict_types=1);

namespace App\Http;

use App\Entity\Task;
use App\Entity\User;
use App\Repository\TaskRepository;
use App\Service\TaskKeyFormat;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\DependencyInjection\Attribute\AsTaggedItem;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Controller\ValueResolverInterface;
use Symfony\Component\HttpKernel\ControllerMetadata\ArgumentMetadata;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Gives a controller argument typed `Task` the current user's task named by the {key} route
 * parameter, or answers 404: for a malformed key, a missing task and another user's task alike.
 * Like Laravel's scoped route model binding, so no controller can forget the owner check.
 *
 * Priority 150 puts it before Doctrine's EntityValueResolver (110), which would load a Task by
 * id or by a {task} route parameter without checking the owner.
 */
#[AsTaggedItem(priority: 150)]
final readonly class OwnedTaskResolver implements ValueResolverInterface
{
    public function __construct(
        private Security $security,
        private TaskKeyFormat $keys,
        private TaskRepository $tasks,
    ) {
    }

    /** @return iterable<Task> */
    public function resolve(Request $request, ArgumentMetadata $argument): iterable
    {
        $key = $request->attributes->get('key');
        if (Task::class !== $argument->getType() || !\is_string($key)) {
            return [];
        }

        $user = $this->security->getUser();
        if (!$user instanceof User) {
            throw new \LogicException('access_control lets only logged-in users reach task routes.');
        }

        $number = $this->keys->parse($key);
        $task = null === $number ? null : $this->tasks->findOwned($user, $number);
        if (null === $task) {
            throw new NotFoundHttpException('Task not found.');
        }

        return [$task];
    }
}
