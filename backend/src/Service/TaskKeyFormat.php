<?php

declare(strict_types=1);

namespace App\Service;

use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Turns a task's per-user number into its key and back (ADR-0006): the prefix, then the number
 * zero-padded to a minimum width. "ZEN" and 5 give ZEN00001, and ZEN100000 after ZEN99999.
 */
final readonly class TaskKeyFormat
{
    /** The largest task number: PostgreSQL's integer column. */
    public const int MAX_NUMBER = 2147483647;

    public function __construct(
        #[Autowire('%env(TASK_KEY_PREFIX)%')]
        private string $prefix,
        #[Autowire('%env(int:TASK_KEY_DIGITS)%')]
        private int $digits,
    ) {
        if (1 !== preg_match('/^[A-Z]{1,10}\z/', $prefix)) {
            throw new \InvalidArgumentException(\sprintf('TASK_KEY_PREFIX must be 1 to 10 uppercase letters, "%s" given.', $prefix));
        }
        if ($digits < 1 || $digits > \strlen((string) self::MAX_NUMBER)) {
            throw new \InvalidArgumentException(\sprintf('TASK_KEY_DIGITS must be between 1 and %d, %d given.', \strlen((string) self::MAX_NUMBER), $digits));
        }
    }

    public function format(int $number): string
    {
        return $this->prefix.str_pad((string) $number, $this->digits, '0', \STR_PAD_LEFT);
    }

    /**
     * The number of a key in its canonical form, or null for anything else, so that every task
     * has exactly one key and a malformed one is simply not found.
     */
    public function parse(string $key): ?int
    {
        if (!str_starts_with($key, $this->prefix)) {
            return null;
        }

        $digits = substr($key, \strlen($this->prefix));
        // The length check keeps the cast below from overflowing on absurdly long input.
        if (!ctype_digit($digits) || \strlen($digits) > \strlen((string) self::MAX_NUMBER)) {
            return null;
        }

        $number = (int) $digits;
        if ($number < 1 || $number > self::MAX_NUMBER || $this->format($number) !== $key) {
            return null;
        }

        return $number;
    }
}
