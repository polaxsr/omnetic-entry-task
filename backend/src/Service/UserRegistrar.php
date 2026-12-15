<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\User;
use App\Repository\UserRepository;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final readonly class UserRegistrar
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private UserRepository $users,
        private UserPasswordHasherInterface $passwordHasher,
    ) {
    }

    /** @throws UsernameTakenException when the username exists in any letter case */
    public function register(string $username, string $plainPassword): User
    {
        // The friendly check; the unique index below decides when two requests race.
        if (null !== $this->users->loadUserByIdentifier($username)) {
            throw new UsernameTakenException();
        }

        $user = new User($username, '');
        $user->setPassword($this->passwordHasher->hashPassword($user, $plainPassword));
        $this->entityManager->persist($user);

        try {
            $this->entityManager->flush();
        } catch (UniqueConstraintViolationException) {
            throw new UsernameTakenException();
        }

        return $user;
    }
}
