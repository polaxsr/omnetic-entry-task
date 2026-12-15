<?php

declare(strict_types=1);

namespace App\Tests\Service;

use App\Service\TaskKeyFormat;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/** ADR-0006: prefix + number zero-padded to a minimum width; one canonical key per number. */
final class TaskKeyFormatTest extends TestCase
{
    public function testPadsTheNumberToTheConfiguredWidth(): void
    {
        $format = new TaskKeyFormat('ZEN', 5);

        self::assertSame('ZEN00001', $format->format(1));
        self::assertSame('ZEN00042', $format->format(42));
        self::assertSame('ZEN99999', $format->format(99999));
    }

    public function testTheWidthIsAMinimumNotALimit(): void
    {
        self::assertSame('ZEN100000', new TaskKeyFormat('ZEN', 5)->format(100000));
    }

    public function testPrefixAndWidthComeFromConfig(): void
    {
        self::assertSame('TODO007', new TaskKeyFormat('TODO', 3)->format(7));
    }

    public function testParsesACanonicalKeyBackToItsNumber(): void
    {
        $format = new TaskKeyFormat('ZEN', 5);

        self::assertSame(1, $format->parse('ZEN00001'));
        self::assertSame(100000, $format->parse('ZEN100000'));
        self::assertSame(2147483647, $format->parse('ZEN2147483647'));
    }

    /** Every task has exactly one key: any other spelling of it matches nothing (404). */
    #[DataProvider('nonCanonicalKeys')]
    public function testRejectsKeysThatAreNotCanonical(string $key): void
    {
        self::assertNull(new TaskKeyFormat('ZEN', 5)->parse($key));
    }

    /** @return iterable<string, array{string}> */
    public static function nonCanonicalKeys(): iterable
    {
        yield 'too short' => ['ZEN1'];
        yield 'extra leading zero' => ['ZEN000001'];
        yield 'lowercase prefix' => ['zen00001'];
        yield 'other prefix' => ['ABC00001'];
        yield 'no number' => ['ZEN'];
        yield 'not digits' => ['ZEN0000a'];
        yield 'sign' => ['ZEN-0001'];
        yield 'number zero' => ['ZEN00000'];
        yield 'above the column maximum' => ['ZEN2147483648'];
        yield 'far above PHP_INT_MAX' => ['ZEN99999999999999999999'];
        yield 'whitespace' => [' ZEN00001'];
        yield 'empty' => [''];
    }

    #[DataProvider('invalidConfig')]
    public function testRejectsInvalidConfig(string $prefix, int $digits): void
    {
        $this->expectException(\InvalidArgumentException::class);

        new TaskKeyFormat($prefix, $digits);
    }

    /** @return iterable<string, array{string, int}> */
    public static function invalidConfig(): iterable
    {
        yield 'empty prefix' => ['', 5];
        yield 'trailing newline' => ["ZEN\n", 5];
        yield 'lowercase prefix' => ['zen', 5];
        yield 'digits in prefix' => ['ZEN1', 5];
        yield 'prefix too long' => ['ABCDEFGHIJK', 5];
        yield 'no digits' => ['ZEN', 0];
        yield 'more digits than an integer has' => ['ZEN', 11];
    }
}
