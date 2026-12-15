<?php

declare(strict_types=1);

namespace App\Tests\Http;

use App\Http\OwnedTaskResolver;
use Symfony\Bridge\Doctrine\ArgumentResolver\EntityValueResolver;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\HttpKernel\Controller\ArgumentResolver;
use Symfony\Component\HttpKernel\Controller\ArgumentResolver\TraceableValueResolver;
use Symfony\Component\HttpKernel\Controller\TraceableArgumentResolver;

final class OwnedTaskResolverTest extends KernelTestCase
{
    /**
     * Doctrine's resolver loads an entity by id, or by a route parameter named like the argument,
     * without any owner check. A Task argument must reach OwnedTaskResolver first, whatever route
     * parameters a future endpoint has. Reads the resolver order Symfony actually uses.
     */
    public function testRunsBeforeDoctrinesEntityResolver(): void
    {
        // Debug mode (dev and test) wraps the resolver to time it.
        $traceable = self::getContainer()->get('argument_resolver');
        $argumentResolver = new \ReflectionProperty(TraceableArgumentResolver::class, 'resolver')->getValue($traceable);
        self::assertInstanceOf(ArgumentResolver::class, $argumentResolver);

        $order = [];
        $resolvers = new \ReflectionProperty(ArgumentResolver::class, 'argumentValueResolvers')->getValue($argumentResolver);
        self::assertIsIterable($resolvers);
        foreach ($resolvers as $resolver) {
            if ($resolver instanceof TraceableValueResolver) {
                $resolver = new \ReflectionProperty(TraceableValueResolver::class, 'inner')->getValue($resolver);
            }
            self::assertIsObject($resolver);
            $order[] = $resolver::class;
        }

        $owned = array_search(OwnedTaskResolver::class, $order, true);
        $doctrine = array_search(EntityValueResolver::class, $order, true);
        self::assertIsInt($owned);
        self::assertIsInt($doctrine);
        self::assertLessThan($doctrine, $owned);
    }
}
