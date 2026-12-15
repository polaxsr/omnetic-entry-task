<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/** Swagger UI for the contract served by OpenApiController. */
#[Route('/api/docs', name: 'api_docs', methods: ['GET'])]
final readonly class ApiDocsController
{
    private const string SWAGGER_UI = 'https://unpkg.com/swagger-ui-dist@5.36.0';

    public function __invoke(): Response
    {
        $ui = self::SWAGGER_UI;

        return new Response(<<<HTML
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="utf-8">
              <title>Zentask API</title>
              <link rel="stylesheet" href="{$ui}/swagger-ui.css">
            </head>
            <body>
              <div id="swagger-ui"></div>
              <script src="{$ui}/swagger-ui-bundle.js" crossorigin></script>
              <script>
                window.ui = SwaggerUIBundle({ url: '/api/openapi.yaml', dom_id: '#swagger-ui' });
              </script>
            </body>
            </html>
            HTML);
    }
}
