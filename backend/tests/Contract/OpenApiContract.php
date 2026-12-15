<?php

declare(strict_types=1);

namespace App\Tests\Contract;

use Opis\JsonSchema\Errors\ErrorFormatter;
use Opis\JsonSchema\Validator;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Yaml\Yaml;

/**
 * Checks real responses against docs/api/openapi.yaml (ADR-0005), so the code and the contract
 * cannot drift apart. The file is mounted read-only into the api container (compose.yaml).
 */
final class OpenApiContract
{
    public const string PATH = '/srv/openapi/openapi.yaml';
    private const string DOCUMENT_ID = 'https://zentask.test/openapi.json';

    private static ?self $instance = null;

    private function __construct(
        private readonly mixed $document,
        private readonly Validator $validator,
    ) {
    }

    public static function get(): self
    {
        if (null === self::$instance) {
            // Objects, not arrays: JSON Schema tells {} and [] apart.
            $document = json_decode(json_encode(Yaml::parseFile(self::PATH), \JSON_THROW_ON_ERROR), false, 512, \JSON_THROW_ON_ERROR);
            if (!\is_object($document)) {
                throw new \RuntimeException(\sprintf('%s is not an OpenAPI document.', self::PATH));
            }
            $validator = new Validator();
            // Register the whole document, so "#/components/schemas/..." references resolve.
            $validator->resolver()?->registerRaw($document, self::DOCUMENT_ID);
            self::$instance = new self($document, $validator);
        }

        return self::$instance;
    }

    /**
     * Lists how the response breaks the contract of the operation; empty when it matches.
     *
     * @return list<string>
     */
    public function violations(string $method, string $path, Response $response): array
    {
        $method = strtolower($method);
        $status = (string) $response->getStatusCode();
        $prefix = \sprintf('%s %s %s', strtoupper($method), $path, $status);

        $operation = '#/paths/'.self::escape($path).'/'.$method;
        if (!\is_object($this->at($operation))) {
            return [\sprintf('%s: the contract has no such operation.', $prefix)];
        }

        $pointer = $operation.'/responses/'.$status;
        if (null === $this->at($pointer)) {
            return [\sprintf('%s: the status is not documented.', $prefix)];
        }
        $pointer = $this->dereference($pointer);

        $body = (string) $response->getContent();
        $content = $this->at($pointer.'/content');
        if (!\is_object($content)) {
            return '' === $body ? [] : [\sprintf('%s: the contract documents no body.', $prefix)];
        }

        $mediaType = trim(explode(';', (string) $response->headers->get('Content-Type'))[0]);
        if (!property_exists($content, $mediaType)) {
            return [\sprintf('%s: media type "%s" is not documented.', $prefix, $mediaType)];
        }

        $schema = self::DOCUMENT_ID.self::uriFragment($pointer.'/content/'.self::escape($mediaType).'/schema');
        $error = $this->validator->validate(json_decode($body, false, 512, \JSON_THROW_ON_ERROR), $schema)->error();
        if (null === $error) {
            return [];
        }

        $problems = [];
        foreach ((new ErrorFormatter())->format($error) as $where => $messages) {
            foreach ((array) $messages as $message) {
                $problems[] = \sprintf('%s at "%s": %s', $prefix, $where, \is_string($message) ? $message : json_encode($message));
            }
        }

        return $problems;
    }

    /** Follows "$ref" (local references only) until the pointer names a real node. */
    private function dereference(string $pointer): string
    {
        $node = $this->at($pointer);
        while (\is_object($node) && isset($node->{'$ref'}) && \is_string($node->{'$ref'})) {
            $pointer = $node->{'$ref'};
            $node = $this->at($pointer);
        }

        return $pointer;
    }

    /** Reads the node at a JSON pointer such as "#/paths/~1api~1health/get"; null if absent. */
    private function at(string $pointer): mixed
    {
        $node = $this->document;
        foreach (explode('/', substr($pointer, 2)) as $segment) {
            $segment = str_replace(['~1', '~0'], ['/', '~'], $segment);
            if (!\is_object($node) || !property_exists($node, $segment)) {
                return null;
            }
            $node = $node->{$segment};
        }

        return $node;
    }

    /**
     * A JSON pointer used as a URI fragment must be percent-encoded (RFC 6901, section 6):
     * "#/paths/~1api~1tasks~1{key}" is not a valid URI, "{" and "}" are not allowed there.
     */
    private static function uriFragment(string $pointer): string
    {
        return '#'.implode('/', array_map(rawurlencode(...), explode('/', substr($pointer, 1))));
    }

    private static function escape(string $segment): string
    {
        return str_replace(['~', '/'], ['~0', '~1'], $segment);
    }
}
