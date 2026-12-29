import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  AppShell,
  Badge,
  Button,
  Card,
  DataTable,
  Descriptions,
  DetailLayout,
  Dialog,
  EmptyState,
  EvidenceBlock,
  Flex,
  Grid,
  Icon,
  Link,
  PageHeader,
  Queue,
  QueuePage,
  RecordBrowser,
  RecordList,
  Skeleton,
  Space,
  Status,
  Timeline,
  Typography,
  type NavigationItem,
} from '../../src/system'
import { guidance } from '../guidance'
import { expect, waitFor, within } from 'storybook/test'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { inbox, details, shellRecords } from '../fixtures'
const meta = {
  id: 'kijun-appshell',
  title: 'Kijun 专用/AppShell 应用外框',
  component: AppShell,
  tags: ['autodocs'],
  parameters: { ...guidance('AppShell'), surface: 'product' },
  args: {
    workspace: '星河研发',
    navigation: [
      { label: '任务', icon: 'Layers', href: '#tasks', current: true },
      { label: '审核', icon: 'Inbox', href: '#reviews' },
    ],
    account: { name: '林宁', initials: 'LN', role: '管理员' },
    children: null,
  },
} satisfies Meta<typeof AppShell>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: '工作台与队列',
  render: (args) => {
    const [page, navigate] = useState('#tasks')
    const [value, select] = useState(inbox[0].id)
    const [query, search] = useState('')
    const [scope, changeScope] = useState('all')
    const scoped = inbox.filter((row) => scope === 'all' || row.subtitle === scope)
    const reviews = scoped.filter((row) => row.status === '待审批')
    const data = page === '#tasks' ? scoped : reviews
    const rows = data.filter((row) => [row.title, row.subtitle].join(' ').includes(query))
    const current = rows.find((r) => r.id === value) ?? rows[0]
    return (
      <AppShell
        workspace={args.workspace}
        account={args.account}
        navigation={args.navigation.map((item) => ({
          ...item,
          current: page === item.href,
          count: item.href === '#reviews' ? reviews.length : undefined,
        }))}
        onNavigate={(href) => {
          navigate(href)
          search('')
        }}
        onHome={() => {
          navigate('#tasks')
          search('')
        }}
        project={{
          value: scope,
          options: [
            { value: 'all', label: '全部项目' },
            ...inbox.map((row) => ({
              label: row.subtitle,
              value: row.subtitle,
              icon:
                row.id === 'pay' ? (
                  <span aria-hidden="true">
                    <Icon name="Box" size={17} />
                  </span>
                ) : undefined,
            })),
          ],
          onChange: (key) => {
            changeScope(key)
            search('')
          },
        }}
      >
        <QueuePage
          title={page === '#tasks' ? '任务队列' : '待审核'}
          count={data.length}
          scopeKey={page + ':' + scope}
          items={rows}
          value={current?.id}
          onChange={select}
          searchLabel="搜索任务"
          query={query}
          onQueryChange={search}
          onClear={() => search('')}
          panelLabel="任务详情"
        >
          {current && (
            <>
              <h2>{current.title}</h2>
              <p>{details[current.id]}</p>
              {current.id === 'pay' && (
                <EvidenceBlock
                  title="集成测试记录"
                  format="log"
                  text={Array.from({ length: 18 }, (_, i) =>
                    [
                      '用例 ' + String(i + 1).padStart(2, '0') + '   并发请求 ' + (i + 1) * 2 + ' 次',
                      '写入 1 次，重复请求已合并',
                      '断言通过',
                    ].join('\n'),
                  ).join('\n')}
                />
              )}
            </>
          )}
        </QueuePage>
      </AppShell>
    )
  },
  play: async ({ canvas, userEvent }) => {
    const header = canvas.getByRole('banner')
    const expand = canvas.queryByRole('button', { name: '展开导航' })
    if (expand) {
      const project = canvas.getByRole('button', { name: 'payments-api' })
      await expect(project.querySelector('svg')).toBeVisible()
      const web = canvas.getByRole('button', { name: 'web-console' })
      await expect(web.querySelector('[data-initial="W"]')).toBeVisible()
      await expect(header).toContainElement(expand)
      await userEvent.click(expand)
      const close = canvas.getByRole('button', { name: '收起导航' })
      await expect(close).toHaveFocus()
      const handle = canvas.queryByRole('separator', { name: '调整侧栏宽度' })
      if (handle) {
        handle.focus()
        await userEvent.keyboard('{ArrowRight}')
        await expect(handle).toHaveAttribute('aria-valuenow', '236')
        await userEvent.keyboard('{Enter}')
      }
      await userEvent.click(close)
      await expect(canvas.getByRole('button', { name: '展开导航' })).toHaveFocus()
    } else {
      const open = canvas.getByRole('button', { name: '打开导航' })
      await userEvent.click(open)
      await expect(canvas.getByRole('dialog')).toBeVisible()
      await userEvent.keyboard('{Escape}')
      await expect(open).toHaveFocus()
    }
    const profile = canvas.getByRole('button', { name: /账户菜单/ })
    await userEvent.click(profile)
    await expect(canvas.getByRole('menu')).toBeVisible()
    await userEvent.click(canvas.getByRole('searchbox'))
    await expect(canvas.queryByRole('menu')).toBeNull()
  },
}
export const Expanded: Story = {
  name: '展开的管理后台',
  args: {
    admin: true,
    environment: 'PROD',
    defaultCollapsed: false,
    project: 'payments-api',
    navigation: [{ label: '运行策略', icon: 'Layers', href: '#policy', current: true }],
    children: <PageHeader title="运行策略" desc="当前项目的生产环境设置。" />,
  },
  play: async ({ canvas, userEvent }) => {
    const close = canvas.queryByRole('button', { name: '收起导航' })
    if (close) {
      await userEvent.click(close)
      await expect(canvas.getByRole('button', { name: '展开导航' })).toBeVisible()
      await userEvent.click(canvas.getByRole('button', { name: '展开导航' }))
    }
    await expect(canvas.getByRole('heading', { name: '运行策略' })).toBeVisible()
  },
}
// 发布单的详情。处理后，左侧列表和导航里的数量一起变。
function ReleaseDetail({
  row,
  rows,
  onOpen,
  onDecide,
}: {
  row: (typeof shellRecords)[string][number]
  rows: (typeof shellRecords)[string]
  onOpen: (id: string) => void
  onDecide: (status: string, tone: 'active' | 'negative') => void
}) {
  const [asking, ask] = useState<'approve' | 'reject'>()
  const cancel = useRef<HTMLButtonElement>(null)
  const latest = {
    待审批: ['等待审批', '批准后分三批更新生产实例。'],
    发布中: ['审批通过', '正在更新第一批实例。'],
    已拒绝: ['审批未通过', '已退回给' + row.owner + '修改。'],
    已发布: ['发布完成', '12 个生产实例运行正常。'],
  }[row.status]!
  return (
    <DetailLayout
      header={{
        back: ['发布单', '#/releases'],
        title: row.title,
        tag: <Status tone={row.tone} label={row.status} />,
        desc: (
          <>
            <span>{row.subtitle}</span>
            <span>{row.id}</span>
          </>
        ),
        tools: row.todo && (
          <>
            <Button aria-haspopup="dialog" onClick={() => ask('reject')}>
              拒绝
            </Button>
            <Button variant="primary" aria-haspopup="dialog" onClick={() => ask('approve')}>
              批准发布
            </Button>
          </>
        ),
      }}
      context={
        <Space vertical gap={12}>
          <Typography as="h2">发布单</Typography>
          <Queue
            label="发布单"
            items={rows.map((item) => ({ ...item, icon: <ProjectMark name={item.subtitle} size={24} /> }))}
            value={row.id}
            onChange={onOpen}
          />
        </Space>
      }
    >
      <Space vertical gap={20}>
        <Descriptions
          variant="strip"
          items={[
            { label: '项目', value: row.subtitle },
            { label: '目标环境', value: '生产' },
            { label: '影响范围', value: '12 个实例' },
            { label: '提交人', value: row.owner },
          ]}
        />
        <Grid columns={2} minWidth={300} gap={20}>
          <Card title="发布前检查" headingLevel={2} divided extra="3 项通过">
            <RecordList
              label="发布前检查"
              items={[
                { id: 'unit', title: '单元测试', description: '412 条用例' },
                { id: 'regression', title: '回归测试', description: '预发布环境，186 条用例' },
                { id: 'image', title: '镜像扫描', description: '没有高危漏洞' },
              ].map((item) => ({ ...item, action: <Status tone="positive" label="通过" /> }))}
            />
          </Card>
          <Card title="处理记录" headingLevel={2} divided extra="12-23">
            <Timeline
              label="处理记录"
              items={[
                { title: '提交发布单', time: '18:20', detail: row.owner + '提交，目标是生产环境。' },
                { title: '预发布验证通过', time: '18:42', detail: '2 个实例运行正常。' },
                { title: latest[0], time: '18:45', detail: latest[1] },
              ]}
            />
          </Card>
        </Grid>
      </Space>
      <Dialog
        open={!!asking}
        title={asking === 'reject' ? '拒绝这次发布？' : '批准发布到生产？'}
        description={
          asking === 'reject'
            ? '发布单退回给' + row.owner + '，生产环境保持现有版本。'
            : row.subtitle + ' 的 12 个生产实例会分三批更新。'
        }
        initialFocus={cancel}
        onClose={() => ask(undefined)}
        footer={
          <>
            <Button ref={cancel} onClick={() => ask(undefined)}>
              取消
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (asking === 'reject') onDecide('已拒绝', 'negative')
                else onDecide('发布中', 'active')
                ask(undefined)
              }}
            >
              {asking === 'reject' ? '确认拒绝' : '确认批准'}
            </Button>
          </>
        }
      />
    </DetailLayout>
  )
}
// 项目还没有图标时，用首字母代替，画法和侧栏里的项目相同。
function ProjectMark({ name, size }: { name: string; size: number }) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'grid',
        flex: 'none',
        placeItems: 'center',
        width: size,
        height: size,
        borderRadius: size / 4,
        background: 'var(--ah-accent-mark)',
        color: 'var(--ah-bg-surface)',
        fontSize: size / 2,
        fontWeight: 'var(--ah-weight-semibold)',
      }}
    >
      {name[0].toUpperCase()}
    </span>
  )
}
// 示例里没有路由。接入项目后删掉它，由路由处理页面里的链接。
function useLinks(root: RefObject<HTMLElement | null>, visit: (href: string) => void) {
  useEffect(() => {
    const doc = root.current!.ownerDocument
    const follow = (event: MouseEvent) => {
      // 带修饰键的点击和在新标签页打开的系统，都交给浏览器。
      const { metaKey, ctrlKey, shiftKey, altKey, defaultPrevented } = event
      const link = (event.target as Element).closest('a')
      if (metaKey || ctrlKey || shiftKey || altKey || defaultPrevented) return
      if (!link || link.hasAttribute('target') || !root.current?.contains(link)) return
      event.preventDefault()
      visit(link.getAttribute('href')!)
    }
    doc.addEventListener('click', follow)
    return () => doc.removeEventListener('click', follow)
  })
}
export const Nested: Story = {
  name: '多级导航',
  args: {
    defaultCollapsed: false,
    navigation: [
      { label: '概览', icon: 'House', href: '#/overview' },
      {
        label: '交付',
        icon: 'Box',
        children: [
          { label: '发布单', icon: 'Inbox', href: '#/releases' },
          { label: '制品', icon: 'Layers', href: '#/artifacts' },
          {
            label: '环境',
            children: [
              { label: '预发布', icon: 'TestTubeDiagonal', href: '#/environments/staging' },
              { label: '生产', icon: 'Globe', href: '#/environments/production' },
            ],
          },
        ],
      },
      {
        label: '质量',
        icon: 'ShieldCheck',
        children: [
          { label: '测试报告', icon: 'FileCheck2', href: '#/reports' },
          { label: '缺陷', icon: 'ShieldAlert', href: '#/defects' },
        ],
      },
      {
        label: '运行',
        icon: 'Activity',
        children: [
          { label: '服务', icon: 'Network', href: '#/services' },
          { label: '告警', icon: 'Bell', href: '#/alerts' },
          { label: '日志查询', icon: 'FileSearch', href: 'https://example.com/logs', external: true },
        ],
      },
      {
        label: '成本',
        icon: 'ChartNoAxesCombined',
        children: [
          { label: '用量', icon: 'ChartNoAxesColumn', href: '#/usage' },
          { label: '费用报表', icon: 'FileText', href: 'https://example.com/billing', external: true },
        ],
      },
      {
        label: '平台管理',
        short: '平台',
        icon: 'Settings',
        children: [
          { label: '成员', icon: 'Users', href: '#/members' },
          { label: '角色', icon: 'LockKeyhole', href: '#/roles', hidden: true },
          { label: '访问密钥', icon: 'KeyRound', href: '#/keys' },
          { label: '审计日志', icon: 'FileClock', href: '#/audit' },
        ],
      },
    ],
  },
  render: (args) => {
    const [page, visit] = useState('#/releases')
    const [records, update] = useState(shellRecords)
    const [chosen, choose] = useState('R-204')
    const [back, setBack] = useState(false)
    const root = useRef<HTMLDivElement>(null)
    const read = () => requestAnimationFrame(() => root.current?.querySelector('h1')?.focus())
    const open = (href: string) => {
      // 从详情返回时，焦点回到列表里原来那一行。换到其他页面时，从标题开始阅读。
      const returning = page.startsWith(href + '/')
      setBack(returning)
      visit(href)
      if (!returning) read()
    }
    useLinks(root, open)
    // 数量从列表里算出来，导航和页面不会对不上。
    const todo = (href: string) => records[href]?.filter((item) => item.todo).length
    const navigation: NavigationItem[] = args.navigation.map((item) =>
      'children' in item
        ? {
            ...item,
            children: item.children.map((child) =>
              'children' in child ? child : { ...child, count: todo(child.href) },
            ),
          }
        : item,
    )
    // 页面标题直接取导航里的名称，两处不会写得不一样。
    const pages = navigation
      .flatMap((item) => ('children' in item ? item.children : item))
      .flatMap((item) => ('children' in item ? item.children : item))
    const { href, label } = pages.find((item) => (page + '/').startsWith(item.href + '/'))!
    const rows = records[href] ?? []
    const row = rows.find((item) => item.id === chosen) ?? rows[0]
    const detail = rows.find((item) => page === href + '/' + item.id)
    return (
      <div ref={root}>
        <AppShell
          workspace={args.workspace}
          account={args.account}
          navigation={navigation}
          defaultCollapsed={args.defaultCollapsed}
          currentHref={page}
          onNavigate={open}
          onHome={() => open('#/overview')}
        >
          {detail ? (
            <ReleaseDetail
              row={detail}
              rows={rows}
              onOpen={(id) => open(href + '/' + id)}
              onDecide={(status, tone) => {
                const next = { ...detail, status, tone, todo: false }
                update({ ...records, [href]: rows.map((item) => (item === detail ? next : item)) })
                read()
              }}
            />
          ) : row ? (
            <>
              <PageHeader title={label} tag={<Badge label={label} count={rows.length} subtle />} />
              <RecordBrowser
                label={label + '列表'}
                panelLabel={label + '摘要'}
                items={rows.map((item) => ({
                  ...item,
                  icon: <ProjectMark name={item.subtitle} size={24} />,
                }))}
                value={row.id}
                onChange={choose}
                restoreFocus={back}
              >
                <Flex justify="space-between" align="center">
                  <ProjectMark name={row.subtitle} size={37} />
                  <Status tone={row.tone} label={row.status} />
                </Flex>
                <h2>{row.title}</h2>
                <Descriptions
                  variant="rows"
                  items={[
                    { label: '项目', value: row.subtitle },
                    { label: '编号', value: row.id },
                    { label: '负责人', value: row.owner },
                  ]}
                />
                {href === '#/releases' && (
                  <Flex justify="end">
                    <Link variant="primary" href={href + '/' + row.id}>
                      查看发布单
                      <Icon name="ArrowRight" size={17} />
                    </Link>
                  </Flex>
                )}
              </RecordBrowser>
            </>
          ) : (
            <>
              <PageHeader title={label} />
              <EmptyState title="暂无记录" />
            </>
          )}
        </AppShell>
      </div>
    )
  },
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const narrow = canvas.queryByRole('button', { name: '打开导航' })
    if (narrow) await userEvent.click(narrow)
    const nav = within(canvas.getByRole('navigation', { name: '主导航' }))
    const link = (name: string) => nav.queryByRole('link', { name: name + '，主导航' })
    const group = (name: string) => nav.getByRole('button', { name })
    await step('当前页所在的分组已经展开，其余分组收起并显示合计', async () => {
      await expect(link('发布单 2')).toHaveAttribute('aria-current', 'page')
      await expect(link('生产')).toBeVisible()
      await expect(group('交付')).toHaveAttribute('aria-expanded', 'true')
      await expect(group('质量，5 项待处理')).toHaveAttribute('aria-expanded', 'false')
      await expect(link('测试报告')).toBeNull()
    })
    await step('分组只负责展开，可以同时打开多个', async () => {
      await userEvent.click(group('质量，5 项待处理'))
      await expect(link('测试报告')).toBeVisible()
      await expect(link('缺陷 5')).toBeVisible()
      await expect(link('发布单 2')).toBeVisible()
      await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('发布单')
    })
    await step('收起当前页所在的分组后，仍留着当前页', async () => {
      await userEvent.click(group('交付'))
      await expect(link('制品')).toBeNull()
      await expect(link('发布单 2')).toHaveAttribute('aria-current', 'page')
      await userEvent.click(group('交付'))
      await expect(link('制品')).toBeVisible()
    })
    await step('分组里的分组和页面左边对齐，里面的页面往里一格，可以单独收起', async () => {
      const mark = (row: HTMLElement) => {
        const { left, width } = row.querySelector('svg')!.getBoundingClientRect()
        return left + width / 2
      }
      const text = (row: HTMLElement) => row.querySelector('span')!.getBoundingClientRect().left
      const environments = group('环境')
      await expect(mark(environments)).toBeCloseTo(mark(link('制品')!), 0)
      await expect(text(environments)).toBeCloseTo(text(link('制品')!), 0)
      // 图标宽 17px，右移一格后左边正好对齐「环境」的名称。
      await expect(mark(link('生产')!) - 17 / 2).toBeCloseTo(text(environments), 0)
      await userEvent.click(environments)
      await expect(environments).toHaveAttribute('aria-expanded', 'false')
      await expect(link('生产')).toBeNull()
      await expect(link('制品')).toBeVisible()
      await userEvent.click(environments)
      await expect(link('生产')).toBeVisible()
    })
    await step('没有权限的入口不显示，其他系统在新标签页打开', async () => {
      await userEvent.click(group('平台管理'))
      await expect(link('成员')).toBeVisible()
      await expect(link('角色')).toBeNull()
      await userEvent.click(group('成本'))
      await expect(link('费用报表，在新标签页打开')).toHaveAttribute('target', '_blank')
    })
    if (narrow) return
    const heading = () => canvas.getByRole('heading', { level: 1 })
    await step('详情页仍标出所属的列表，返回后焦点回到原来那一行', async () => {
      await userEvent.click(canvas.getByRole('link', { name: '查看发布单' }))
      await waitFor(() => expect(heading()).toHaveFocus())
      await expect(link('发布单 2')).toHaveAttribute('aria-current', 'true')
      await userEvent.click(canvas.getByRole('link', { name: '发布单' }))
      await expect(link('发布单 2')).toHaveAttribute('aria-current', 'page')
      await waitFor(() => expect(canvas.getByRole('button', { name: /^合并重复的支付回调/ })).toHaveFocus())
    })
    await step('处理完一项，导航里的数量跟着减少', async () => {
      await userEvent.click(canvas.getByRole('link', { name: '查看发布单' }))
      await userEvent.click(canvas.getByRole('button', { name: '批准发布' }))
      const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog')
      await waitFor(() => expect(within(dialog).getByRole('button', { name: '取消' })).toHaveFocus())
      await userEvent.click(within(dialog).getByRole('button', { name: '确认批准' }))
      await waitFor(() => expect(heading()).toHaveFocus())
      await expect(canvas.queryByRole('button', { name: '批准发布' })).toBeNull()
      await expect(link('发布单 1')).toHaveAttribute('aria-current', 'true')
      await userEvent.click(canvas.getByRole('link', { name: '发布单' }))
    })
    await step('收起后从旁边弹出分组，方向键选择页面，Esc 关闭并还焦', async () => {
      await userEvent.click(canvas.getByRole('button', { name: '收起导航' }))
      const trigger = group('质量，5 项待处理')
      await userEvent.click(trigger)
      const flyout = nav.getByRole('group', { name: '质量' })
      await waitFor(() =>
        expect(flyout.getBoundingClientRect().left).toBeGreaterThan(trigger.getBoundingClientRect().right),
      )
      await expect(link('测试报告')).toHaveFocus()
      await userEvent.keyboard('{ArrowDown}')
      await expect(link('缺陷 5')).toHaveFocus()
      await userEvent.keyboard('{Escape}')
      await expect(trigger).toHaveFocus()
      await expect(nav.queryByRole('group', { name: '质量' })).toBeNull()
      await userEvent.click(trigger)
      await userEvent.click(link('缺陷 5')!)
      await waitFor(() => expect(heading()).toHaveFocus())
      await expect(heading()).toHaveTextContent('缺陷')
      // 导航写 5 项，打开后就有 5 条。
      const list = within(canvas.getByRole('navigation', { name: '缺陷列表' }))
      await expect(list.getAllByRole('button')).toHaveLength(5)
      await expect(trigger).toHaveAttribute('aria-current', 'true')
    })
  },
}
// 质量中心是另一个系统。单独打开时带导航和顶栏，嵌进别的系统时只留正文。
function QualityCenter({
  embedded,
  page = '#/reports',
  confirmed,
  onConfirm,
}: {
  embedded?: boolean
  page?: string
  confirmed: boolean
  onConfirm: (confirmed: boolean) => void
}) {
  const [current, open] = useState(page)
  const defects = shellRecords['#/defects'].filter((item) => item.subtitle === 'auth-service')
  return (
    <AppShell
      embedded={embedded}
      workspace="质量中心"
      account={{ name: '林宁', initials: 'LN', role: '测试负责人' }}
      navigation={[
        { label: '测试报告', icon: 'FileCheck2', href: '#/reports', count: confirmed ? 0 : 1 },
        { label: '缺陷', icon: 'ShieldAlert', href: '#/defects', count: defects.length },
      ]}
      currentHref={current}
      onNavigate={open}
    >
      {current === '#/reports' ? (
        <DetailLayout
          header={{
            title: 'auth-service 回归测试',
            tag: <Status tone={confirmed ? 'neutral' : 'waiting'} label={confirmed ? '已确认' : '待确认'} />,
            desc: (
              <>
                <span>测试报告 T-88</span>
                <span>feat/token-refresh</span>
                <span>12-23 18:20</span>
              </>
            ),
            tools: (
              <Button variant={confirmed ? 'secondary' : 'primary'} onClick={() => onConfirm(!confirmed)}>
                {confirmed ? '撤回确认' : '确认失败用例'}
              </Button>
            ),
          }}
        >
          <Space vertical gap={20}>
            <Descriptions
              variant="strip"
              items={[
                { label: '用例', value: '186 条' },
                { label: '失败', value: '2 条' },
                { label: '通过', value: '184 条' },
                { label: '耗时', value: '4 分 12 秒' },
              ]}
            />
            <Grid columns={2} minWidth={300} gap={20}>
              <Card
                title="失败用例"
                headingLevel={2}
                divided
                extra="2 条"
                footer="确认后，测试负责人不再收到这份报告的提醒。"
              >
                <RecordList
                  label="失败用例"
                  items={[
                    { id: 'renew', title: '令牌过期后自动续期', description: '期望返回 200，实际返回 401' },
                    {
                      id: 'once',
                      title: '同时续期时只签发一次',
                      description: '期望签发 1 次，实际签发 2 次',
                    },
                  ].map((item) => ({ ...item, action: <Status tone="negative" label="失败" /> }))}
                />
              </Card>
              <Card title="执行过程" headingLevel={2} divided extra="预发布环境">
                <Timeline
                  label="执行过程"
                  items={[
                    { title: '创建任务', time: '18:16:02', detail: '张然推送了 feat/token-refresh。' },
                    { title: '准备环境', time: '18:16:20', detail: '启动 2 个实例，用时 28 秒。' },
                    { title: '执行用例', time: '18:16:48', detail: '184 条通过，2 条失败。' },
                    { title: '生成报告', time: '18:20:14' },
                  ]}
                />
              </Card>
            </Grid>
          </Space>
        </DetailLayout>
      ) : (
        <DetailLayout
          header={{ title: '缺陷', desc: 'auth-service 有 ' + defects.length + ' 条未关闭的缺陷。' }}
        >
          <DataTable
            caption="未关闭的缺陷"
            hideCaption
            rows={defects}
            rowKey={(item) => item.id}
            columns={[
              { key: 'title', label: '缺陷', rowHeader: true, cell: (item) => item.title },
              { key: 'id', label: '编号', cell: (item) => item.id },
              { key: 'owner', label: '处理人', cell: (item) => item.owner },
              {
                key: 'status',
                label: '状态',
                cell: (item) => <Status tone={item.tone} label={item.status} />,
              },
            ]}
          />
        </DetailLayout>
      )}
    </AppShell>
  )
}
export const Embedded: Story = {
  name: '嵌入页面，只留正文',
  args: { embedded: true },
  render: (args) => {
    const [confirmed, confirm] = useState(false)
    return <QualityCenter embedded={args.embedded} confirmed={confirmed} onConfirm={confirm} />
  },
  play: async ({ canvas, args, userEvent }) => {
    const main = within(canvas.getByRole('main'))
    await expect(main.getByRole('heading', { level: 1 })).toHaveTextContent('auth-service 回归测试')
    await userEvent.click(main.getByRole('button', { name: '确认失败用例' }))
    await expect(main.getByText('已确认')).toBeVisible()
    await userEvent.click(main.getByRole('button', { name: '撤回确认' }))
    if (!args.embedded) return
    await expect(canvas.queryByRole('navigation')).toBeNull()
    await expect(canvas.queryByText('质量中心')).toBeNull()
    await expect(canvas.queryByRole('button', { name: /账户菜单/ })).toBeNull()
  },
}
export const Hosting: Story = {
  name: '外层提供导航',
  args: { defaultCollapsed: false },
  render: (args) => {
    const [page, open] = useState('#/reports')
    const [state, setState] = useState('ready')
    const [answers, setAnswers] = useState(false)
    // 对方处理完后通知外层，导航里的数量跟着变。放在 iframe 里时用 postMessage。
    const [confirmed, confirm] = useState(false)
    const root = useRef<HTMLDivElement>(null)
    const moved = useRef(false)
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
    useEffect(() => {
      // 换页或重试后，从标题开始阅读。放在 iframe 里时，改为聚焦 iframe。
      if (moved.current) root.current?.querySelector('h1')?.focus()
    }, [page, state])
    const navigation: NavigationItem[] = [
      { label: '概览', icon: 'House', href: '#/overview' },
      {
        label: '交付',
        icon: 'Box',
        defaultOpen: true,
        children: [
          { label: '发布单', icon: 'Inbox', href: '#/releases', count: 2 },
          { label: '制品', icon: 'Layers', href: '#/artifacts' },
        ],
      },
      {
        label: '质量',
        icon: 'ShieldCheck',
        children: [
          { label: '测试报告', icon: 'FileCheck2', href: '#/reports', count: confirmed ? 0 : 1 },
          { label: '缺陷', icon: 'ShieldAlert', href: '#/defects', count: 2 },
        ],
      },
    ]
    const pages = navigation.flatMap((item) => ('children' in item ? item.children : item))
    const title = pages.find((item) => item.href === page)?.label
    // 这两个地址由质量中心提供，其余是外层自己的页面。
    const guest = (href: string) => href === '#/reports' || href === '#/defects'
    const load = (href: string, result: string) => {
      moved.current = true
      open(href)
      clearTimeout(timer.current)
      if (!guest(href)) return
      setState('loading')
      // 放在 iframe 里时，对方拒绝嵌入或报错也会触发 load，不能用它判断。
      // 让对方显示后用 postMessage 报到，核对来源后才算打开，过时没有报到就算打不开。
      timer.current = setTimeout(() => setState(result), 600)
    }
    return (
      <div ref={root}>
        <AppShell
          workspace={args.workspace}
          account={args.account}
          navigation={navigation}
          defaultCollapsed={args.defaultCollapsed}
          currentHref={page}
          onNavigate={(href) => load(href, href === '#/defects' && !answers ? 'failed' : 'ready')}
        >
          {!guest(page) ? (
            <>
              <PageHeader title={title} />
              <EmptyState title="暂无记录" />
            </>
          ) : state === 'ready' ? (
            <QualityCenter embedded key={page} page={page} confirmed={confirmed} onConfirm={confirm} />
          ) : (
            <>
              <PageHeader title={title} />
              {state === 'loading' ? (
                <Skeleton rows={6} label={'正在打开' + title} />
              ) : (
                <EmptyState
                  title={title + '没有打开'}
                  action={
                    <Space>
                      <Button
                        onClick={() => {
                          setAnswers(true)
                          load(page, 'ready')
                        }}
                      >
                        重试
                      </Button>
                      <Link variant="quiet" href="https://example.com/defects" target="_blank" rel="noopener">
                        在新标签页打开
                        <Icon name="ArrowUpRight" size={14} />
                      </Link>
                    </Space>
                  }
                >
                  质量中心没有响应，其他页面仍可使用。
                </EmptyState>
              )}
            </>
          )}
        </AppShell>
      </div>
    )
  },
  play: async ({ canvas, userEvent, step }) => {
    const heading = () => canvas.getByRole('heading', { level: 1 })
    const visit = async (name: string) => {
      const menu = canvas.queryByRole('button', { name: '打开导航' })
      if (menu) await userEvent.click(menu)
      const nav = within(canvas.getByRole('navigation', { name: '主导航' }))
      await userEvent.click(nav.getByRole('link', { name: name + '，主导航' }))
    }
    await step('整页只有一套导航、一个主内容区和一个标题', async () => {
      await expect(canvas.getAllByRole('main')).toHaveLength(1)
      await expect(canvas.getAllByRole('heading', { level: 1 })).toHaveLength(1)
      await expect(canvas.getAllByRole('button', { name: /账户菜单/ })).toHaveLength(1)
      await expect(canvas.queryByText('质量中心')).toBeNull()
    })
    await step('对方打不开时，外层说明原因并提供重试', async () => {
      await visit('缺陷 2')
      await expect(within(canvas.getByRole('main')).getByRole('status')).toHaveTextContent('正在打开缺陷')
      await waitFor(() => expect(canvas.getByText('缺陷没有打开')).toBeVisible())
      await waitFor(() => expect(heading()).toHaveFocus())
      await userEvent.click(canvas.getByRole('button', { name: '重试' }))
      await waitFor(() => expect(canvas.getByRole('table', { name: '未关闭的缺陷' })).toBeVisible())
      await waitFor(() => expect(heading()).toHaveFocus())
    })
    await step('在对方的页面里处理完，外层的数量跟着减少', async () => {
      await visit('测试报告 1')
      await waitFor(() => expect(heading()).toHaveTextContent('auth-service 回归测试'))
      await userEvent.click(canvas.getByRole('button', { name: '确认失败用例' }))
      await visit('测试报告')
      await waitFor(() => expect(canvas.getByRole('button', { name: '撤回确认' })).toBeVisible())
      await userEvent.click(canvas.getByRole('button', { name: '撤回确认' }))
    })
  },
}
