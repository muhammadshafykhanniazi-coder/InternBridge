// Deny by default: every route must carry an explicit authorization guard
// (a permission, a role, "any logged-in user" or "public"). A new route
// without one fails this test (acceptance test 17).
process.env.NODE_ENV = 'test';
const { createApp } = require('../../src/app');

function collectRoutes(stack, prefix = '', inherited = []) {
  const routes = [];
  const routerLevel = [...inherited];
  for (const layer of stack) {
    if (layer.route) {
      const handlers = layer.route.stack.map((l) => l.handle);
      const methods = Object.keys(layer.route.methods).map((m) => m.toUpperCase());
      routes.push({ path: prefix + layer.route.path, methods, handlers: [...routerLevel, ...handlers] });
    } else if (layer.handle && layer.handle.stack) {
      // A mounted router (e.g. /api/v1/users): look inside it, keeping guards added with router.use().
      routes.push(...collectRoutes(layer.handle.stack, prefix, routerLevel));
    } else if (layer.handle) {
      routerLevel.push(layer.handle);
    }
  }
  return routes;
}

describe('route guards', () => {
  const app = createApp();
  const stack = app.router ? app.router.stack : app._router.stack;
  const routes = collectRoutes(stack);

  test('the app has routes to check', () => {
    expect(routes.length).toBeGreaterThan(5);
  });

  test.each(routes.map((r) => [`${r.methods.join(',')} ${r.path}`, r]))('%s has an authorization guard', (name, route) => {
    const guards = route.handlers.filter((h) => h && h.isAuthorizationGuard);
    expect(guards.length).toBeGreaterThan(0);
  });
});
