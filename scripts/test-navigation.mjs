// Runs the code that other projects copy as real pages: the navigation examples, and the two files
// that docs/03 gives for showing another system in an iframe. Each engine gets a real pointer and
// keyboard, because popups, focus and cross-origin frames are where the engines differ.
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { settle } from './browser/inspect.mjs'

const portal = 'https://portal.example.com'
const quality = 'https://quality.example.com'

async function pageOf(source, element) {
  const { outputFiles } = await build({
    stdin: {
      contents:
        source +
        "\nimport { createRoot } from 'react-dom/client'\n" +
        `createRoot(document.getElementById('root')!).render(${element})`,
      loader: 'tsx',
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    minify: true,
    format: 'esm',
    jsx: 'automatic',
    loader: { '.css': 'empty' },
  })
  return (
    '<!doctype html><html lang="zh-CN" data-theme="light"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    `<style>${readFileSync('dist/kijun.css', 'utf8')}${readFileSync('examples/application/root.css', 'utf8')}</style>` +
    `<div id="root"></div><script type="module">${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`
  )
}
const html = (body) => ({ contentType: 'text/html;charset=utf-8', body })
const near = (a, b, text) => assert.ok(Math.abs(a - b) <= 1, text + ': ' + a + ' and ' + b)

async function open(browser, viewport) {
  const context = await browser.newContext({ viewport, locale: 'zh-CN', reducedMotion: 'reduce' })
  context.setDefaultTimeout(5000)
  const errors = []
  context.on('weberror', (event) => errors.push(event.error().message))
  return { context, errors, page: await context.newPage() }
}

function example(id) {
  const { entries } = JSON.parse(readFileSync('dist/agent-index.json', 'utf8'))
  const { storyExample } = entries.find((entry) => entry.id === id)
  const [, name] = storyExample.match(/export default function (\w+)/)
  return pageOf(storyExample, `<${name} />`)
}

export async function verifyNavigation(browser) {
  const [document, settings] = await Promise.all([
    example('kijun-appshell--nested'),
    example('compose--navigation-settings'),
  ])
  const { context, errors, page } = await open(browser, { width: 1440, height: 900 })
  try {
    await context.route('https://example.com/**', (route) => route.fulfill(html('<h1>其他系统</h1>')))
    await context.route(portal + '/**', (route) =>
      route.fulfill(html(route.request().url().endsWith('/settings') ? settings : document)),
    )
    const side = page.locator('.side')
    const nav = page.getByRole('navigation', { name: '主导航' })
    const group = (name) => nav.getByRole('button', { name: new RegExp('^' + name) })
    const link = (name) => nav.getByRole('link', { name: new RegExp('^' + name) })
    const title = () => page.locator('h1').textContent()
    const start = async (viewport) => {
      await page.setViewportSize(viewport)
      await page.goto(portal + '/')
      await page.locator('h1').waitFor()
      await page.evaluate(settle)
    }

    await start({ width: 1440, height: 900 })
    const rows = () =>
      nav.evaluate((el) =>
        [...el.querySelectorAll('a')].map((row) => {
          const box = row.getBoundingClientRect()
          const text = document.createRange()
          text.selectNodeContents(row)
          const shown = text.getBoundingClientRect()
          const icon = row.querySelector('svg').getBoundingClientRect()
          return {
            right: box.right,
            height: box.height,
            icon: icon.left + icon.width / 2,
            inside: shown.top >= box.top && shown.bottom <= box.bottom && shown.right <= box.right,
          }
        }),
      )
    const usual = await rows()
    assert.ok(usual.length >= 5)
    // A group inside a group is one more row next to the pages. Its own pages start below its name.
    const shape = (locator) =>
      locator.evaluate((row) => {
        const box = row.getBoundingClientRect()
        const icon = row.querySelector('svg')
        const mark = icon.getBoundingClientRect()
        const name = row.querySelector('span')
        const { fontSize, fontWeight, color } = getComputedStyle(name)
        return {
          height: box.height,
          right: box.right,
          start: mark.left,
          // A turned arrow swaps its width and height, so its middle is what stays in place.
          mark: mark.left + mark.width / 2,
          turn: getComputedStyle(icon).transform,
          name: name.getBoundingClientRect().left,
          type: [fontSize, fontWeight, color],
          fill: getComputedStyle(row).backgroundColor,
        }
      })
    const aligned = async (where) => {
      const sibling = await shape(link('制品'))
      const branch = await shape(group('环境'))
      const inner = await shape(link('生产'))
      near(branch.mark, sibling.mark, 'The arrow takes the place of an icon' + where)
      near(branch.name, sibling.name, 'A group lines up with the pages next to it' + where)
      near(branch.height, sibling.height, 'A group is as high as a page' + where)
      near(inner.start, branch.name, 'The pages of a group start below its name' + where)
      near(inner.right, sibling.right, 'A row keeps its full width at every level' + where)
      assert.deepEqual(branch.type, sibling.type, 'The name of a group is set like a page' + where)
      assert.notEqual(branch.turn, 'none', 'The arrow of an open group points down' + where)
      return { sibling, branch, inner }
    }
    const { sibling, branch, inner } = await aligned(' in the sidebar')
    assert.equal(branch.fill, sibling.fill, 'An open group does not look like the current page')
    for (const row of usual) {
      near(row.height, 36, 'Every page row has the same height')
      near(row.icon, row.icon > sibling.mark + 1 ? inner.mark : sibling.mark, 'Pages line up on each level')
    }
    near(branch.height, 36, 'A group is as high as a page')
    await link('制品').evaluate((row) => {
      const text = document.createTreeWalker(row, NodeFilter.SHOW_TEXT).nextNode()
      text.data = '跨项目共享的构建产物与镜像仓库 container-registry-mirror'
    })
    for (const row of await rows()) {
      near(row.right, usual[0].right, 'A long name keeps the width of the row')
      assert.ok(row.inside, 'A long name takes a second line instead of being cut')
    }

    // The last group must stay reachable in a short window.
    await start({ width: 1280, height: 420 })
    await group('平台管理').click()
    await link('审计日志').scrollIntoViewIfNeeded()
    await page.evaluate(settle)
    const bounds = await side.boundingBox()
    const last = await link('审计日志').boundingBox()
    assert.ok(last.y >= bounds.y && last.y + last.height <= bounds.y + bounds.height)
    const toggle = page.getByRole('button', { name: '收起导航' })
    const box = await toggle.boundingBox()
    assert.ok(box.y >= 0 && box.y + box.height <= 420, 'The toggle stays in view')

    // The rail opens a group on click, next to it and inside the window.
    await toggle.click()
    for (const name of ['交付', '质量', '运行', '成本', '平台管理']) {
      const trigger = group(name)
      await trigger.scrollIntoViewIfNeeded()
      await trigger.hover()
      await page.evaluate(settle)
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false', 'Hover must not open ' + name)
      await trigger.click()
      const flyout = nav.getByRole('group', { name, exact: true })
      await flyout.waitFor()
      await page.evaluate(settle)
      const [from, list] = [await trigger.boundingBox(), await flyout.boundingBox()]
      const inside = list.y >= 0 && list.y + list.height <= 420 && list.x + list.width <= 1280
      assert.ok(inside && list.x >= from.x + from.width, name + ' ' + JSON.stringify(list))
      await page.keyboard.press('Escape')
      await flyout.waitFor({ state: 'detached' })
      assert.ok(await trigger.evaluate((el) => el === document.activeElement), 'Escape returns to ' + name)
    }
    // A group inside the popup folds in place. The popup, the focus and the window stay.
    await group('交付').click()
    const flyout = nav.getByRole('group', { name: '交付', exact: true })
    await aligned(' in the popup')
    for (const open of [false, true]) {
      await group('环境').click()
      await page.evaluate(settle)
      assert.equal(await group('环境').getAttribute('aria-expanded'), String(open))
      assert.equal((await shape(group('环境'))).turn === 'none', !open, 'The arrow shows the state')
      assert.equal(await link('生产').count(), open ? 1 : 0)
      const list = await flyout.boundingBox()
      assert.ok(list.y >= 0 && list.y + list.height <= 420, 'The popup stays inside the window')
    }
    // After a press the keys go on from that row. Safari gives a pressed button no focus itself.
    await page.keyboard.press('ArrowDown')
    assert.ok(await link('预发布').evaluate((el) => el === document.activeElement))
    await page.keyboard.press('Escape')
    await flyout.waitFor({ state: 'detached' })
    await group('交付').click()
    await flyout.getByText('交付', { exact: true }).click()
    await page.keyboard.press('Escape')
    await flyout.waitFor({ state: 'detached' })
    await group('交付').click()
    await group('环境').focus()
    await page.keyboard.press('Enter')
    assert.ok(await group('环境').evaluate((el) => el === document.activeElement), 'Folding keeps the focus')
    await page.keyboard.press('ArrowUp')
    assert.ok(await link('制品').evaluate((el) => el === document.activeElement))
    await page.keyboard.press('Escape')
    // The sidebar shows the same groups as the popup did.
    await page.getByRole('button', { name: '展开导航' }).click()
    assert.equal(await group('环境').getAttribute('aria-expanded'), 'false')
    await group('环境').click()
    await link('生产').click()
    assert.equal(await title(), '生产')
    await group('环境').click()
    assert.equal(await link('生产').getAttribute('aria-current'), 'page', 'The page being read stays')
    assert.equal(await link('预发布').count(), 0)
    await group('交付').click()
    near((await shape(link('生产'))).mark, sibling.mark, 'Without its group a page is not indented')
    await page.getByRole('button', { name: '收起导航' }).click()
    await group('质量').click()
    await link('缺陷').click()
    await nav.getByRole('group', { name: '质量' }).waitFor({ state: 'detached' })
    assert.equal(await title(), '缺陷')
    assert.equal(await group('质量').getAttribute('aria-current'), 'true')
    await group('运行').click()
    await page.locator('h1').click()
    await nav.getByRole('group', { name: '运行' }).waitFor({ state: 'detached' })
    // Another system opens in its own tab and leaves this page where it was.
    await group('成本').click()
    const [other] = await Promise.all([page.waitForEvent('popup'), link('费用报表').click()])
    assert.match(other.url(), /^https:\/\/example\.com\//)
    await other.close()
    assert.equal(await title(), '缺陷')
    if (browser.browserType().name() === 'chromium') {
      await page.emulateMedia({ forcedColors: 'active' })
      const marks = await nav.evaluate((el) =>
        [...el.querySelectorAll('[aria-current]')].map(
          (row) => getComputedStyle(row, '::after').borderTopWidth,
        ),
      )
      assert.deepEqual(marks, ['2px'], 'The current entry stays marked without background colors')
      await page.emulateMedia({ forcedColors: 'none' })
    }

    await start({ width: 390, height: 844 })
    await page.getByRole('button', { name: '打开导航' }).click()
    await group('质量').click()
    await link('测试报告').click()
    await nav.waitFor({ state: 'hidden' })
    assert.equal(await title(), '测试报告')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))

    // WebKit gives a pressed button no focus and moves it to the main area instead. A question that
    // closes when it loses focus must still receive the click.
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(portal + '/settings')
    const entry = page.getByRole('treeitem', { name: '制品', exact: true })
    await entry.getByText('制品').click()
    await page.getByRole('heading', { level: 1, name: '编辑页面' }).waitFor()
    await page.getByRole('button', { name: '删除页面' }).click()
    await page.getByRole('button', { name: '删除', exact: true }).click()
    await page.getByRole('heading', { level: 1, name: '导航配置' }).waitFor()
    assert.equal(await entry.count(), 0, 'The confirmed entry is gone')
    assert.deepEqual(errors, [])
    console.log(browser.browserType().name(), 'AppShell groups open by pointer and keyboard in every form')
  } finally {
    await context.close()
  }
}

// Names, counts and missing fields as a server may send them.
const saved = `import { useState } from 'react'
import { AppShell, Menu } from '@douglas-agent/kijun'
const page = (label, more) => ({ label, icon: 'Inbox', href: '#/' + label, ...more })
const pages = (name, size) => Array.from({ length: size }, (_, index) => page(name + index))
const navigation = [
  page('概览', { icon: 'House' }),
  { label: '跨区域基础设施与交付平台', short: '交付', icon: 'Box', children: [
    page('发布单', { count: 12 }),
    { label: '环境', children: [
      page('跨区域灰度发布计划', { count: 12, external: true, href: 'https://example.com/plan' }),
      page('生产'),
    ] },
  ] },
  { label: 'Platform administration', short: '平台', icon: 'Settings', children: [page('审计', { count: 120 }), page('成员')] },
  { label: '质量\\n(QA)', short: '质量', icon: 'ShieldCheck', children: [
    page('缺陷'),
    { label: '环境', children: [page('回归', { count: 3 }), page('压测')] },
  ] },
  { label: '没有图标', short: '无图', defaultOpen: true, children: [page('甲'), page('乙')] },
  { label: '没有页面', icon: 'Box', children: null },
  { label: '排在最后', short: '最后', icon: 'Box', children: [page('丙'), { label: '内层', children: pages('丁', 6) }, page('戊')] },
]
const settings = [
  { label: '基本信息', href: '#/基本信息' },
  { label: '集成', defaultOpen: true, children: [{ label: '令牌', href: '#/令牌', count: 3 }] },
  { label: '安全', defaultOpen: true, children: [{ label: '白名单', href: '#/白名单' }, { label: '记录', children: [] }] },
  { label: '没有地址', children: null },
]
export function App() {
  const [href, open] = useState('#/概览')
  return (
    <AppShell workspace="星河研发" navigation={navigation} defaultCollapsed={false} currentHref={href}
      onNavigate={open} account={{ name: '林宁', role: '管理员' }}>
      <h1>{href.slice(2)}</h1>
      <Menu label="设置" direction="column" items={settings} currentHref="#/令牌" />
    </AppShell>
  )
}`

export async function verifyNavigationData(browser) {
  const document = await pageOf(saved, '<App />')
  const { context, errors, page } = await open(browser, { width: 1280, height: 1100 })
  try {
    await context.route(portal + '/**', (route) => route.fulfill(html(document)))
    await page.goto(portal + '/')
    const nav = page.getByRole('navigation', { name: '主导航' })
    const group = (name) => nav.getByRole('button', { name: new RegExp('^' + name) })
    const link = (name) => nav.getByRole('link', { name: new RegExp('^' + name) })
    const expanded = (name) => group(name).evaluateAll((all) => all.map((el) => el.ariaExpanded))
    const top = async (locator) => (await locator.boundingBox()).y
    const counts = async (where, size) => {
      await page.evaluate(settle)
      const heights = await nav
        .locator('.ah-badge [role=status]')
        .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height))
      assert.equal(heights.length, size, where)
      for (const height of heights) near(height, 20, 'A long name leaves the count on one line ' + where)
    }
    await group('跨区域').waitFor()
    await counts('next to a folded group', 3)
    assert.deepEqual(await expanded('没有图标'), ['true'], 'A missing icon changes nothing else')
    assert.equal(await group('没有页面').count(), 0)
    for (const name of ['跨区域', 'Platform', '质量']) await group(name).click()
    await counts('next to an open group', 4)

    // Two groups may hold a group of the same name. Each keeps its own state.
    assert.deepEqual(await expanded('环境'), ['true', 'true'])
    await group('环境').nth(1).click()
    assert.deepEqual(await expanded('环境'), ['true', 'false'])
    assert.equal(await group('环境').nth(1).textContent(), '环境3', 'A folded group shows what it hides')
    // A line break in a name does not make it a group of the second level.
    const size = (name) =>
      group(name)
        .first()
        .evaluate((el) => getComputedStyle(el).fontSize)
    assert.equal(await size('质量'), await size('Platform'))
    assert.notEqual(await size('质量'), await size('环境'))

    // The drawer shows what was open in the sidebar.
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: '打开导航' }).click()
    assert.deepEqual(await expanded('环境'), ['true', 'false'])
    await page.keyboard.press('Escape')
    await page.setViewportSize({ width: 1280, height: 620 })

    // A list next to the last mark is raised to fit. Folding a part of it moves no row.
    await page.getByRole('button', { name: '收起导航' }).click()
    assert.equal(await nav.locator('.ah-menu-trigger').count(), 5, 'Every group is one mark')
    assert.equal(await group('没有图标').textContent(), '无图')
    await group('排在最后').click()
    await page.evaluate(settle)
    const [before, list] = [await top(group('内层')), nav.getByRole('group', { name: '排在最后' })]
    assert.ok((await top(list)) < (await top(group('排在最后'))), 'The list is raised')
    for (const state of ['false', 'true']) {
      await group('内层').click()
      await page.evaluate(settle)
      assert.deepEqual(await expanded('内层'), [state])
      near(await top(group('内层')), before, 'The pressed row stays under the pointer')
    }
    await page.keyboard.press('Escape')

    // Without icons only a group that shows a further group makes room for its arrow.
    const settings = page.getByRole('navigation', { name: '设置' })
    const left = (text) =>
      settings.getByText(text, { exact: true }).evaluate((el) => el.getBoundingClientRect().left)
    near(await left('白名单'), await left('令牌'), 'The pages of every group start on one line')
    near(await left('令牌'), await left('基本信息'), 'A group without pages takes no room')
    assert.equal(await settings.getByText('没有地址').count(), 0)
    const [row, count] = await settings
      .locator('[aria-current]')
      .evaluate((el) =>
        [el, el.querySelector('[role=status]')].map((node) => getComputedStyle(node).backgroundColor),
      )
    assert.notEqual(count, row, 'The count stands out from the current row')
    assert.deepEqual(errors, [])
    console.log(browser.browserType().name(), 'Saved navigation keeps its shape with any names and counts')
  } finally {
    await context.close()
  }
}

export function hostingCode(folder = '.') {
  const text = readFileSync(folder + '/docs/03-layout-and-dashboard-shell.md', 'utf8')
  const section = text.split('\n## 用 iframe 承载别的系统\n')[1]
  return [...section.matchAll(/```tsx\n([^]*?)```/g)].map((match) => match[1])
}

export async function verifyHosting(browser) {
  const [host, guest] = hostingCode()
  const documents = {
    [portal]: html(await pageOf(host, '<ReportsPage theme="dark" />')),
    [quality]: html(await pageOf(guest, '<QualityCenter />')),
  }
  const { context, errors, page } = await open(browser, { width: 1440, height: 900 })
  try {
    // The other system answers late, fails, refuses to be shown in a frame, and then works.
    let release
    const late = new Promise((resolve) => (release = resolve))
    const answers = [
      { status: 500, body: 'error' },
      { ...documents[quality], headers: { 'x-frame-options': 'DENY' } },
      documents[quality],
    ]
    let requests = 0
    await context.route(portal + '/**', (route) => route.fulfill(documents[portal]))
    await context.route(quality + '/**', async (route) => {
      if (!route.request().isNavigationRequest()) return route.fulfill({ status: 404 })
      requests++
      if (requests === 1) await late
      await route.fulfill(answers[Math.min(requests, answers.length) - 1])
    })
    await page.clock.install()
    // The page finishes loading only with its frames, so do not wait for that.
    await page.goto(portal + '/reports', { waitUntil: 'commit' })
    const frame = page.locator('iframe')
    const main = page.locator('main')
    const loading = main.getByRole('status').filter({ hasText: '正在打开测试报告' })
    const failed = page.getByText('测试报告没有打开')
    const retry = page.getByRole('button', { name: '重试' })
    await loading.waitFor()
    assert.ok(await frame.isHidden())
    // Only the frame itself may say that the other system is ready.
    await page.evaluate(() => window.postMessage('ready', '*'))
    release()
    for (const reason of ['The other system fails', 'It refuses to be framed']) {
      await page.evaluate(settle)
      assert.ok((await loading.isVisible()) && (await frame.isHidden()), reason)
      await page.clock.fastForward(8000)
      await failed.waitFor()
      assert.equal(await frame.count(), 0)
      assert.equal(await main.getAttribute('data-flush'), null)
      await retry.click()
      await loading.waitFor()
    }
    await loading.waitFor({ state: 'detached' })
    const inner = await (await frame.elementHandle()).contentFrame()
    assert.equal(requests, 3, 'Showing the frame must not load it again')
    assert.ok(await frame.evaluate((el) => el === document.activeElement), 'Reading starts in the frame')
    assert.deepEqual(
      await inner.evaluate(() => ({
        title: document.querySelector('h1').textContent,
        mains: document.querySelectorAll('main, [role=main]').length,
        navigation: document.querySelectorAll('nav, header button').length,
        theme: document.documentElement.dataset.theme,
      })),
      { title: 'auth-service 回归测试', mains: 1, navigation: 0, theme: 'dark' },
    )
    await inner.evaluate(() => {
      const long = document.createElement('div')
      long.style.height = '3000px'
      document.querySelector('h1').parentElement.append(long)
    })
    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(settle)
      const shown = await frame.boundingBox()
      const header = await page.locator('[data-kijun-region=header]').boundingBox()
      const state = ' at ' + width
      near(shown.x, header.x, 'The frame starts at the navigation' + state)
      near(shown.y, header.y + header.height, 'The frame starts below the header' + state)
      near(shown.x + shown.width, width, 'The frame reaches the right edge' + state)
      near(shown.y + shown.height, height, 'The frame reaches the bottom' + state)
      await inner.evaluate(() => scrollTo(0, 0))
      await page.mouse.move(shown.x + shown.width / 2, shown.y + shown.height / 2)
      await page.mouse.wheel(0, 400)
      await inner.waitForFunction(() => scrollY > 0)
      assert.equal(await page.evaluate(() => scrollY), 0, 'Only the page in the frame scrolls' + state)
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(quality + '/reports')
    await page.getByRole('heading', { level: 1, name: 'auth-service 回归测试' }).waitFor()
    assert.equal(await page.getByRole('navigation', { name: '主导航' }).count(), 1, 'Alone it has navigation')
    assert.deepEqual(errors, [])
    console.log(browser.browserType().name(), 'The documented iframe host waits, reports a failure and fits')
  } finally {
    await context.close()
  }
}
