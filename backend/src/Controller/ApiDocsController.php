<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Swagger UI for the contract served by OpenApiController.
 *
 * The page runs on the API's origin, where a script could read the session's CSRF token, so the
 * CDN files are pinned with Subresource Integrity and a Content-Security-Policy allows nothing
 * else. Upgrading Swagger UI means updating the version and both hashes together.
 */
#[Route('/api/docs', name: 'api_docs', methods: ['GET'])]
final readonly class ApiDocsController
{
    private const string CDN = 'https://unpkg.com/swagger-ui-dist@5.36.0';
    private const string SCRIPT_INTEGRITY = 'sha384-fUpRgC19yPykTqzdrUbdAg8NTiu16NEKf9U12J+IJWCg8/1mEI8f2+PEIz60Wyd+';
    private const string STYLE_INTEGRITY = 'sha384-z/AtSaOHGn5MJ5auAHXUypohywlIWLBZo1jeGmhdpVIbCnFhxAH92cwdV41oyINc';

    // validatorUrl: null keeps Swagger UI from sending the contract to validator.swagger.io.
    private const string INIT = "window.ui = SwaggerUIBundle({ url: '/api/openapi.yaml', dom_id: '#swagger-ui', validatorUrl: null });";

    public function __invoke(): Response
    {
        $cdn = self::CDN;
        $script = self::SCRIPT_INTEGRITY;
        $style = self::STYLE_INTEGRITY;
        $init = self::INIT;

        $policy = implode('; ', [
            "default-src 'none'",
            // The trailing slash allows the whole directory; without it CSP allows one exact URL.
            \sprintf("script-src %s/ 'sha256-%s'", self::CDN, base64_encode(hash('sha256', self::INIT, true))),
            // Swagger UI sets inline style attributes and uses data: URIs for its icons.
            \sprintf("style-src %s/ 'unsafe-inline'", self::CDN),
            "img-src 'self' data:",
            "connect-src 'self'",
            "base-uri 'none'",
            "form-action 'none'",
            "frame-ancestors 'none'",
        ]);

        return new Response(<<<HTML
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="utf-8">
              <title>Zentask API</title>
              <link rel="stylesheet" href="{$cdn}/swagger-ui.css" integrity="{$style}" crossorigin="anonymous">
            </head>
            <body>
              <div id="swagger-ui"></div>
              <script src="{$cdn}/swagger-ui-bundle.js" integrity="{$script}" crossorigin="anonymous"></script>
              <script>{$init}</script>
            </body>
            </html>
            HTML, Response::HTTP_OK, ['Content-Security-Policy' => $policy]);
    }
}
