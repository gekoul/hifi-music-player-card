// Playwright's global setup: builds test/build/ (HIFI_TEST=1 in rollup.config.js), the card with the test-only themes
// of test/fixtures/themes/ each in its own file, for lazy-themes.spec.ts. dist/ is not touched.
// HIFI_SKIP_TEST_BUILD=1 skips it when test/build/ is already up to date.
export default function buildTest() {
  const proc = (globalThis as any).process;
  if (proc.env.HIFI_SKIP_TEST_BUILD) return;
  const { execSync } = proc.getBuiltinModule('child_process');
  execSync('npx rollup -c --silent', { stdio: 'inherit', env: { ...proc.env, HIFI_TEST: '1' } });
  // and test/build-scale/, the card with 200 made-up themes, for scale.spec.ts
  execSync('npx rollup -c --silent', { stdio: 'inherit', env: { ...proc.env, HIFI_TEST: 'scale' } });
}
