<?php

declare(strict_types=1);

namespace App\Service;

final class UsernameTakenException extends \DomainException
{
    public function __construct()
    {
        parent::__construct('This username is already taken.');
    }
}
