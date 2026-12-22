import {execFileSync} from 'node:child_process';

/**
 * Every run registers several users, and the API allows 10 registrations an hour per client IP.
 * Clearing the limiter's store keeps repeated runs from hitting it; the limit itself stays.
 */
export default function globalSetup() {
  execFileSync(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      'api',
      'php',
      'bin/console',
      'cache:pool:clear',
      'cache.rate_limiter',
    ],
    {stdio: 'ignore'}
  );
}
