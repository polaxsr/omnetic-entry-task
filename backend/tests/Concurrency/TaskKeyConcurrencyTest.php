<?php

declare(strict_types=1);

namespace App\Tests\Concurrency;

use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\TestCase;

/**
 * ADR-0006 under real parallelism: many creates for one user at the same moment must get
 * distinct, gap-free keys. Sequential WebTestCase requests can never race, so this test sends
 * parallel requests to the running server (FrankenPHP serves them on several threads) and uses
 * the development database, where it creates and finally deletes its own user.
 *
 * Each request uses its own session, like one user on several devices: PHP locks a session for
 * the whole request, so requests sharing one cookie are served one after another and never race.
 */
#[Group('concurrency')]
final class TaskKeyConcurrencyTest extends TestCase
{
    private const int REQUESTS = 20;
    private const string PASSWORD = 'correct horse battery';

    private string $baseUrl = 'http://127.0.0.1:8080';
    private ?\PDO $database = null;
    private string $username = '';

    protected function setUp(): void
    {
        if (!$this->serverIsUp()) {
            self::markTestSkipped(\sprintf('No API at %s: run the tests inside the api container.', $this->baseUrl));
        }

        // Created directly, not through /register: its rate limit would trip on repeated runs.
        $this->database = $this->connectToDevelopmentDatabase();
        $this->username = 'concurrency_'.bin2hex(random_bytes(4));
        try {
            $this->database->prepare('INSERT INTO users (username, username_canonical, password, created_at, last_task_number) VALUES (?, ?, ?, NOW(), 0)')
                ->execute([$this->username, $this->username, password_hash(self::PASSWORD, \PASSWORD_BCRYPT)]);
        } catch (\PDOException $exception) {
            $this->database = null;
            self::markTestSkipped('The development database is not migrated: '.$exception->getMessage());
        }
    }

    protected function tearDown(): void
    {
        // Deleting the user deletes their tasks (ON DELETE CASCADE).
        $this->database?->prepare('DELETE FROM users WHERE username_canonical = ?')->execute([$this->username]);
    }

    public function testParallelCreatesGetDistinctSequentialKeys(): void
    {
        $sessions = [];
        for ($i = 1; $i <= self::REQUESTS; ++$i) {
            $sessions[$i] = $this->logIn();
        }

        $multi = curl_multi_init();
        $handles = [];
        foreach ($sessions as $i => [$cookie, $token]) {
            $handle = $this->jsonRequest('POST', '/api/tasks', ['title' => 'Parallel '.$i], $cookie, $token);
            curl_multi_add_handle($multi, $handle);
            $handles[] = $handle;
        }
        do {
            $status = curl_multi_exec($multi, $running);
            if ($running > 0) {
                curl_multi_select($multi);
            }
        } while ($running > 0 && \CURLM_OK === $status);

        $statuses = [];
        $keys = [];
        foreach ($handles as $handle) {
            $statuses[] = curl_getinfo($handle, \CURLINFO_RESPONSE_CODE);
            $body = json_decode((string) curl_multi_getcontent($handle), true);
            $keys[] = \is_array($body) ? ($body['key'] ?? null) : null;
            curl_multi_remove_handle($multi, $handle);
        }
        curl_multi_close($multi);

        self::assertSame(array_fill(0, self::REQUESTS, 201), $statuses, 'Every parallel create succeeds.');

        // The server may run with another TASK_KEY_PREFIX (.env.local): compare the numbers.
        $numbers = array_map(static fn (mixed $key): int => \is_string($key) ? (int) preg_replace('/^[A-Z]+/', '', $key) : 0, $keys);
        sort($numbers);
        self::assertSame(range(1, self::REQUESTS), $numbers, 'Keys are distinct and gap-free.');

        $counter = $this->database?->prepare('SELECT last_task_number FROM users WHERE username_canonical = ?');
        self::assertInstanceOf(\PDOStatement::class, $counter);
        $counter->execute([$this->username]);
        self::assertSame(self::REQUESTS, (int) $counter->fetchColumn(), 'The counter matches the tasks created.');
    }

    /** @return array{string, string} the session cookie and the CSRF token */
    private function logIn(): array
    {
        $handle = $this->jsonRequest('POST', '/api/auth/login', ['username' => $this->username, 'password' => self::PASSWORD]);
        curl_setopt($handle, \CURLOPT_HEADER, true);
        $response = (string) curl_exec($handle);
        self::assertSame(200, curl_getinfo($handle, \CURLINFO_RESPONSE_CODE), $response);

        $headerSize = curl_getinfo($handle, \CURLINFO_HEADER_SIZE);
        if (1 !== preg_match('/^Set-Cookie: (zentask_session=[^;]+)/mi', substr($response, 0, $headerSize), $cookie)) {
            self::fail('Login sets no session cookie.');
        }
        $body = json_decode(substr($response, $headerSize), true);
        self::assertIsArray($body);
        self::assertIsString($body['csrfToken'] ?? null);

        return [$cookie[1], $body['csrfToken']];
    }

    /**
     * @param non-empty-string      $method
     * @param array<string, string> $body
     */
    private function jsonRequest(string $method, string $path, array $body, ?string $cookie = null, ?string $token = null): \CurlHandle
    {
        $headers = ['Content-Type: application/json'];
        if (null !== $token) {
            $headers[] = 'X-CSRF-Token: '.$token;
        }

        $handle = curl_init($this->baseUrl.$path);
        curl_setopt_array($handle, [
            \CURLOPT_CUSTOMREQUEST => $method,
            \CURLOPT_POSTFIELDS => json_encode($body, \JSON_THROW_ON_ERROR),
            \CURLOPT_HTTPHEADER => $headers,
            \CURLOPT_RETURNTRANSFER => true,
            \CURLOPT_TIMEOUT => 30,
        ]);
        if (null !== $cookie && '' !== $cookie) {
            curl_setopt($handle, \CURLOPT_COOKIE, $cookie);
        }

        return $handle;
    }

    private function serverIsUp(): bool
    {
        $handle = curl_init($this->baseUrl.'/api/health');
        curl_setopt_array($handle, [\CURLOPT_RETURNTRANSFER => true, \CURLOPT_TIMEOUT => 2]);
        curl_exec($handle);

        return 200 === curl_getinfo($handle, \CURLINFO_RESPONSE_CODE);
    }

    private function connectToDevelopmentDatabase(): \PDO
    {
        // DATABASE_URL from .env; the test environment's own database adds a "_test" suffix.
        $databaseUrl = $_SERVER['DATABASE_URL'] ?? $_ENV['DATABASE_URL'] ?? null;
        $url = \is_string($databaseUrl) ? parse_url($databaseUrl) : false;
        if (!\is_array($url) || !isset($url['host'], $url['path'], $url['user'])) {
            self::fail('DATABASE_URL is not set.');
        }

        return new \PDO(
            \sprintf('pgsql:host=%s;port=%d;dbname=%s', $url['host'], $url['port'] ?? 5432, ltrim($url['path'], '/')),
            $url['user'],
            $url['pass'] ?? '',
            [\PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION],
        );
    }
}
