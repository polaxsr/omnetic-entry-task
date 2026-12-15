import type {components} from './schema';

// Names for the contract's schemas. `schema.d.ts` is generated from docs/api/openapi.yaml by
// `npm run api:types`; never edit it by hand.
type Schemas = components['schemas'];

export type User = Schemas['User'];
export type Session = Schemas['Session'];
export type Credentials = Schemas['Credentials'];
export type Task = Schemas['Task'];
export type TaskList = Schemas['TaskList'];
export type TaskCreate = Schemas['TaskCreate'];
export type Problem = Schemas['Problem'];
export type ValidationProblem = Schemas['ValidationProblem'];

/**
 * The contract's TaskUpdate. openapi-typescript turns its `anyOf` ("at least one field") into
 * `unknown`, so the shape is written out here; the server enforces the rule with a 422.
 */
export type TaskUpdate = Partial<Pick<Task, 'title' | 'description' | 'completed'>>;
