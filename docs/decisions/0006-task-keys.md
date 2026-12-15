# 0006. Task keys: a per-user counter locked in the creating transaction

- **Status**: Accepted
- **Date**: 2026-12-15

## Context

Every task gets a Jira-like key such as `ZEN00001`. The brief requires keys that are per user,
sequential, unique and never reused, with the prefix and digit count set in backend config, and
generated in application code: no database auto-increment, sequences, triggers or stored
procedures. ADR-0003 chose a counter row locked with `SELECT … FOR UPDATE` and left the details
to this record.

The prototype's mock computes the next key as the highest existing number plus one. That reuses
a key once the newest task is deleted, and two concurrent requests can get the same number, so
it is not a model for the backend (the prototype is a visual reference only, see `AGENTS.md`).

## Decision

**Storage.** Each user row has a counter, `last_task_number`, starting at 0 and never
decremented. Each task stores its `number`. Both are PostgreSQL `integer` columns: about two
billion tasks per user. A unique index on `(user_id, number)` guards against
any bug in the code below.

**Assigning a number** happens in one transaction with the insert:

1. Re-read the user row with a pessimistic write lock: `EntityManager::find()` or `refresh()`
   with `LockMode::PESSIMISTIC_WRITE`, which is `SELECT … FOR UPDATE` on PostgreSQL. A
   concurrent request for the same user waits here until the first transaction ends. **Not**
   `EntityManager::lock()`: the firewall has already loaded the user, and `lock()` takes the row
   lock without reloading it, so the code would increment a stale counter.
2. Increment `last_task_number` and give its value to the new task.
3. Insert the task and commit, which releases the lock.

If the insert fails, the transaction rolls back together with the increment, so a failed request
leaves no gap. Deleting a task never touches the counter, so its key is never handed out again.
Other users are not blocked: each user has their own row.

**The key is derived, not stored**: `prefix . str_pad(number, digits, '0', STR_PAD_LEFT)`. The
prefix and width come from the environment, `TASK_KEY_PREFIX` (default `ZEN`, uppercase letters)
and `TASK_KEY_DIGITS` (default `5`); an invalid value fails at startup.

**Width is a minimum, not a limit.** After `ZEN99999` comes `ZEN100000`. Refusing to create the
user's hundred-thousandth task would be worse than a key one character longer. The counter
itself ends at the `integer` maximum (2 147 483 647): a user's next create after that fails with
a `500`. Unreachable for a todo list, so not handled further.

**Looking a key up** parses it back to a number: it must start with the prefix and continue with
digits only, and formatting the number again must give exactly the same string. So `ZEN1`,
`zen00001` and `ZEN000001` match nothing and get `404`, and every task has exactly one key. A
number above the column's maximum (2 147 483 647) is a `404` too, decided before any query, so
`ZEN99999999999` cannot make the database fail with an out-of-range error.

## Alternatives considered

- **`MAX(number) + 1` over the user's tasks**: reuses keys after deletes and races without a
  lock (the prototype's approach).
- **Database sequences, identity columns or triggers**: forbidden by the brief, and a sequence
  is global, not per user.
- **Atomic `UPDATE users SET last_task_number = last_task_number + 1 … RETURNING`**: one
  statement instead of a locked read plus a write, equally safe. Rejected only to keep the
  generator in Doctrine's entity model, which is easier to follow and to unit test; it is the
  natural optimisation if the lock ever shows up in profiles.
- **Optimistic locking with retries**: avoids waiting, but turns contention into errors that
  every caller must retry. Concurrent task creation by one user is rare, so waiting is cheaper.
- **A separate counter table**: cleaner if several kinds of keys appear later; one column is
  enough for one.
- **Storing the formatted key**: keeps old keys stable if the prefix changes, but duplicates
  data that can drift from the number. The prefix is a deployment setting, like a Jira project
  key.

## Consequences

- Correct under concurrency without any database feature the brief forbids. A test fires
  parallel create requests for one user and asserts distinct, gap-free numbers. It needs real
  parallelism (separate processes or database connections): sequential requests in a
  `WebTestCase` never race.
- Creating a task locks its owner's row for the length of one short transaction.
- Changing `TASK_KEY_PREFIX` renames every existing key, and old links stop working. Changing
  `TASK_KEY_DIGITS` reformats them the same way, though two keys never become equal. If the
  prefix must be able to change, store the formatted key at creation instead.
- Keys may have gaps (deleted tasks), but never repeat.
