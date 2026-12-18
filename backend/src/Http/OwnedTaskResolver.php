<?php

declare(strict_types=1);

namespace App\Http;

use App\Entity\Task;
use App\Entity\User;
use App\Repository\TaskRepository;
use App\Task\TaskKeys;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\DependencyInjection\Attribute\AsTaggedItem;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Controller\ValueResolverInterface;
use Symfony\Component\HttpKernel\ControllerMetadata\ArgumentMetadata;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * A `Task` argument is the current user's task named by {key}, or a 404 (ADR-0005). Priority 150
 * runs it before Doctrine's EntityValueResolver (110), which would not check the owner.
 */
#[AsTaggedItem(priority: 150)]
final readonly class OwnedTaskResolver implements ValueResolverInterface
{
    public function __construct(
        private Security $security,
        private TaskKeys $keys,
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
