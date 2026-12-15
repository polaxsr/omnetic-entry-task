<?php

declare(strict_types=1);

namespace App\Dto;

/** Text rules shared by the task request DTOs. */
final class Text
{
    /**
     * C0 control characters and DEL, except tab, line feed and carriage return. PostgreSQL would
     * cut a text off at a NUL byte, and the others have no place in a title or description.
     */
    public const string NO_CONTROL_CHARACTERS = '/^[^\x00-\x08\x0B\x0C\x0E-\x1F\x7F]*$/u';

    /** trim() that also strips Unicode spaces such as U+00A0 and U+2003, and the BOM. */
    public static function trim(string $text): string
    {
        return preg_replace('/^[\s\p{Z}\x{FEFF}]+|[\s\p{Z}\x{FEFF}]+$/u', '', $text) ?? $text;
    }
}
