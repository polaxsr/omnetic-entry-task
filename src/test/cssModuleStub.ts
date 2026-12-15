/** CSS Modules in Jest: every class name maps to itself, so tests can still see it. */
export default new Proxy({} as Record<string, string>, {
  get: (_target, key) => (key === '__esModule' ? false : String(key)),
});
