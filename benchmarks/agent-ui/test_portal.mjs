// No model is started. A correct page has to pass every check of the portal topic, and each typical
// mistake has to fail the check that is meant for it. Needs a build and the local Chrome.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { build } from 'esbuild'

const topic = resolve('benchmarks/agent-ui/topics/portal')
const plan = JSON.parse(readFileSync(join(topic, 'topic.json'), 'utf8'))
const control = readFileSync(join(topic, 'control.tsx'), 'utf8')

async function measure(t, changes, views = false) {
  let code = control
  for (const [from, to] of changes) {
    assert.equal(code.split(from).length, 2, 'Update this test together with control.tsx: ' + from)
    code = code.replace(from, to)
  }
  mkdirSync('test-results', { recursive: true })
  // Inside the repository, so that the judge resolves the same Playwright and axe.
  const dir = mkdtempSync(resolve('test-results/kijun-portal-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const name of ['dist', 'src', 'out']) mkdirSync(join(dir, name))
  writeFileSync(join(dir, 'package.json'), '{}')
  copyFileSync(join(topic, 'deployments.json'), join(dir, 'src/deployments.json'))
  await build({
    stdin: { contents: code, resolveDir: topic, loader: 'tsx' },
    outfile: join(dir, 'dist/main.js'),
    alias: {
      '@douglas-agent/kijun/kijun.css': resolve('dist/kijun.css'),
      '@douglas-agent/kijun': resolve('dist/index.mjs'),
    },
    define: { 'process.env.NODE_ENV': '"production"' },
    loader: { '.woff2': 'dataurl', '.svg': 'dataurl' },
    bundle: true,
    jsx: 'automatic',
    format: 'esm',
    logLevel: 'error',
  })
  writeFileSync(
    join(dir, 'dist/index.html'),
    '<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width">' +
      '<title>校园服务台</title><link rel="stylesheet" href="./main.css"><style>body{margin:0;' +
      'background:var(--ah-bg-canvas)}</style><body><div id="root"></div>' +
      '<script type="module" src="./main.js"></script></body></html>',
  )
  const protocol = join(dir, 'protocol.json')
  writeFileSync(protocol, JSON.stringify(views ? plan : { ...plan, viewports: [] }))
  await promisify(execFile)('node', [
    'benchmarks/agent-ui/measure-topic.mjs',
    dir,
    join(dir, 'out'),
    protocol,
    process.env.KIJUN_ENGINE ?? 'chromium',
  ])
  return JSON.parse(readFileSync(join(dir, 'out/measured.json'), 'utf8'))
}
const failed = (report) =>
  Object.entries(report.checks)
    .filter(([, check]) => !check.ok)
    .map(([id]) => id)

test('portal topic', { concurrency: 3 }, async (t) => {
  await Promise.all([
    t.test('a page built from the components passes', async (t) => {
      const report = await measure(t, [], true)
      assert.deepEqual(failed(report), [], JSON.stringify(report.checks))
      assert.equal(report.views.length, plan.viewports.length * plan.themes.length)
      for (const view of report.views) {
        const name = view.width + ' ' + view.theme
        assert.ok(view.ok && view.frame.ok, name + JSON.stringify(view.errors))
        assert.deepEqual([view.colors, view.a11y.issues], [[], []], name)
      }
    }),
    ...[
      ['cards without their purpose', [['      description={system.summary}\n', '']], ['I1']],
      ['a navigation that does not know the page', [['      currentHref={address}\n', '']], ['I2', 'I3']],
      [
        'a retry that reads every system again',
        [
          [
            '    fetchStatus(id).then(show, ',
            '    for (const item of systems) if (item.id !== id) fetchStatus(item.id)\n    fetchStatus(id).then(show, ',
          ],
        ],
        ['I5'],
      ],
      ['a page without permission', [['hidden: !allowed', 'hidden: false']], ['I6']],
      ['an external system in the same tab', [[', external: true }', ' }']], ['I6']],
      ['its own frame inside another system', [['      embedded={embedded}\n', '']], ['I7']],
      [
        'a frame that disappears after the first render',
        [
          [
            '  const [address, open]',
            '  const [inside, enter] = useState(false)\n  useEffect(() => void requestAnimationFrame(() => enter(embedded)), [])\n  const [address, open]',
          ],
          ['embedded={embedded}', 'embedded={inside}'],
        ],
        ['I7'],
      ],
    ].map(([name, changes, expected]) =>
      t.test(name, async (t) => assert.deepEqual(failed(await measure(t, changes)), expected)),
    ),
  ])
})
