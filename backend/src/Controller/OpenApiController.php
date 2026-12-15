<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/** Serves the hand-written contract, docs/api/openapi.yaml (ADR-0005). */
#[Route('/api/openapi.yaml', name: 'api_openapi', methods: ['GET'])]
final readonly class OpenApiController
{
    public function __construct(
        #[Autowire('%app.openapi_path%')]
        private string $openApiPath,
    ) {
    }

    public function __invoke(): Response
    {
        $contract = file_get_contents($this->openApiPath);
        if (false === $contract) {
            throw new \RuntimeException(\sprintf('Cannot read the contract at %s.', $this->openApiPath));
        }

        return new Response($contract, Response::HTTP_OK, ['Content-Type' => 'application/yaml; charset=utf-8']);
    }
}
