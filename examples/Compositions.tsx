'use client'
// 可独立使用的交互示例。应用根节点加载 @douglas-agent/kijun/kijun.css，数据与保存回执均为本地演示。
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import {
  AppShell,
  Badge,
  Button,
  Card,
  ChangeSummary,
  Collapse,
  CommandSearch,
  DataTable,
  Descriptions,
  DetailLayout,
  Dialog,
  Drawer,
  EmptyState,
  Field,
  Flex,
  Form,
  FormPreviewLayout,
  Grid,
  Icon,
  IconButton,
  InputNumber,
  Layout,
  Link,
  Message,
  NavigationPreview,
  Notice,
  PageHeader,
  Popconfirm,
  QueryTable,
  Progress,
  Radio,
  RecordBrowser,
  RecordList,
  SegmentedControl,
  SelectField,
  Space,
  Statistic,
  Status,
  Tag,
  Timeline,
  Tree,
  Typography,
  type IconProps,
  type NavigationItem,
  type NavigationLink,
  type TreeNode,
} from '@douglas-agent/kijun'

export function ConsoleLayout() {
  const [page, setPage] = useState('overview')
  return (
    <Layout
      header={
        <Space>
          <strong>Orbit Labs</strong>
          <Tag>预发布</Tag>
        </Space>
      }
      sidebarWidth={204}
      sidebar={
        <SegmentedControl
          label="管理区域"
          value={page}
          onChange={setPage}
          options={[
            { value: 'overview', label: '概览' },
            { value: 'project', label: '项目' },
          ]}
        />
      }
    >
      {page === 'overview' ? (
        <Grid columns={2}>
          <Statistic label="活跃项目" value={12} />
          <Statistic label="待审变更" value={2} />
        </Grid>
      ) : (
        <Descriptions
          label="项目范围"
          items={[
            { label: '当前项目', value: 'payments-api' },
            { label: '负责人', value: '张然' },
          ]}
        />
      )}
    </Layout>
  )
}

export function PolicyForm() {
  const [weight, setWeight] = useState<number | null>(15)
  const [receipt, setReceipt] = useState('')
  const valid = weight !== null && weight >= 0 && weight <= 100 && Number.isInteger(weight)
  return (
    <div onChange={() => setReceipt('')}>
      <Form
        label="路由草稿"
        submitLabel="保存分流草稿"
        onSubmit={(data) => {
          if (valid)
            setReceipt(
              String(data.get('route')) +
                ' · 主路由 ' +
                (100 - weight) +
                '%，候选路由 ' +
                weight +
                '%。预发布环境尚未应用。',
            )
        }}
      >
        <Field
          label="路由名"
          name="route"
          defaultValue="payments-canary"
          required
          pattern="[a-z](?:[a-z0-9]|-){1,38}[a-z0-9]"
          hint="3 至 40 位小写字母、数字或短横线，以字母开头，不能以短横线结尾。"
        />
        <InputNumber
          label="候选路由权重（%）"
          name="weight"
          required
          value={weight}
          onChange={setWeight}
          min={0}
          max={100}
          step={1}
          error={!valid ? '请输入 0 至 100 之间的整数。' : undefined}
        />
        {valid && <Progress label="主路由剩余权重" value={100 - weight} />}
        {receipt && (
          <Notice tone="success" live="polite" title="已保存草稿">
            {receipt}
          </Notice>
        )}
      </Form>
    </div>
  )
}

const resources = [
  { name: 'payments-api', latency: 850, active: true },
  { name: 'auth-service', latency: 912, active: true },
  { name: 'payments-canary', latency: 730, active: false },
  { name: 'docs-site', latency: 450, active: true },
  { name: 'web-console', latency: 930, active: true },
]
export function QueryTableExample() {
  return (
    <QueryTable
      searchLabel="筛选路由" placeholder="输入路由名" caption="预发布路由"
      pageSize={3} rows={resources} rowKey={row=>row.name}
      defaultValue={{query:'',page:1,sort:{key:'latency',direction:'ascending'}}}
      matches={(row,query)=>row.name.includes(query.toLowerCase())}
      columns={[
        { key:'name',label:'路由',rowHeader:true,cell:row=>row.name },
        { key:'active',label:'状态',cell:row=><Status tone={row.active?'positive':'neutral'} label={row.active?'已启用':'已停用'}/> },
        { key:'latency',sortable:true,label:'延迟（ms）',align:'end',cell:row=>row.latency },
      ]}
      emptyTitle="没有符合条件的路由"
    />
  )
}

export function ResourceDetails() {
  return (
    <Card title="payments-primary" extra={<Status tone="positive" label="已启用" />}>
      <Space vertical gap={20}>
        <Descriptions
          label="当前配置"
          items={[
            { label: '项目', value: 'payments-api' },
            { label: '版本', value: 'v12' },
            { label: '当前流量', value: '85%' },
            { label: '环境', value: '预发布' },
          ]}
        />
        <Collapse title="查看版本记录">
          <Timeline
            label="路由变更"
            items={[
              { title: 'v11 · 主路由 100%', time: '12 月 21 日 10:35' },
              { title: 'v12 · 主路由 85%', time: '12 月 22 日 14:10', detail: '候选路由分配 15%。' },
            ]}
          />
        </Collapse>
      </Space>
    </Card>
  )
}

const artifacts = [
  { id: 'art_1704', type: 'report', title: '回归测试摘要', format: 'Markdown', detail: '186 个用例全部通过' },
  {
    id: 'art_1705',
    type: 'patch',
    title: '缓存失效补丁',
    format: 'Diff',
    detail: '涉及 2 个文件，共新增 18 行、删除 4 行',
  },
  {
    id: 'art_1706',
    type: 'report',
    title: '性能报告',
    format: 'JSON',
    detail: '第 95 百分位响应耗时下降 48 毫秒',
  },
]
export function ArtifactList() {
  const [filter, setFilter] = useState('all'),
    [active, setActive] = useState('')
  const item = artifacts.find((row) => row.id === active)
  return (
    <Space vertical gap={12}>
      <SegmentedControl
        label="产物类型"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: '全部' },
          { value: 'report', label: '报告' },
          { value: 'patch', label: '补丁' },
        ]}
      />
      <RecordList
        label="运行产物"
        items={artifacts
          .filter((row) => filter === 'all' || filter === row.type)
          .map((row) => ({
            id: row.id,
            title: row.title,
            description: row.id + ' · ' + row.format,
            action: (
              <Button size="sm" aria-label={'查看' + row.title} onClick={() => setActive(row.id)}>
                查看
              </Button>
            ),
          }))}
      />
      <Drawer title={item?.title ?? '产物详情'} open={!!item} onChange={() => setActive('')}>
        {item && (
          <Descriptions
            label="产物信息"
            columns={1}
            items={[
              { label: '产物编号', value: item.id },
              { label: '内容摘要', value: item.detail },
            ]}
          />
        )}
      </Drawer>
    </Space>
  )
}

export function EditableTable() {
  const [rows, setRows] = useState([
    { project: 'payments-api', limit: 4 },
    { project: 'web-console', limit: 8 },
  ])
  const [active, setActive] = useState(''),
    [draft, edit] = useState<number | null>(null),
    [notice, report] = useState('')
  const controls = useRef(new Map<string, HTMLButtonElement>())
  const valid = draft !== null && Number.isInteger(draft) && draft >= 1 && draft <= 16
  function finish(save: boolean) {
    if (save && !valid) return
    if (save) {
      setRows(rows.map((row) => (row.project === active ? { ...row, limit: draft! } : row)))
      report(active + ' 的并发上限已保存为 ' + draft)
    }
    setActive('')
    edit(null)
    requestAnimationFrame(() => controls.current.get(active)?.focus())
  }
  return (
    <div
      onKeyDown={(e) => {
        if (active && e.key === 'Escape') {
          e.preventDefault()
          finish(false)
        }
      }}
    >
      <DataTable
        caption="预发布项目配额"
        rows={rows}
        rowKey={(row) => row.project}
        columns={[
          { key: 'project', label: '项目', rowHeader: true, cell: (row) => row.project },
          {
            key: 'limit',
            label: '并发上限',
            cell: (row) =>
              active === row.project ? (
                <InputNumber
                  label="新上限"
                  min={1}
                  max={16}
                  value={draft}
                  onChange={edit}
                  error={valid ? undefined : '仅可填 1 至 16 的整数。'}
                />
              ) : (
                row.limit
              ),
          },
          {
            key: 'action',
            label: '操作',
            cell: (row) =>
              active === row.project ? (
                <Space>
                  <Button size="sm" variant="primary" disabled={!valid} onClick={() => finish(true)}>
                    保存
                  </Button>
                  <Button size="sm" onClick={() => finish(false)}>
                    取消
                  </Button>
                </Space>
              ) : (
                <Button
                  size="sm"
                  aria-label={'编辑 ' + row.project}
                  ref={(el) => {
                    if (el) controls.current.set(row.project, el)
                    else controls.current.delete(row.project)
                  }}
                  disabled={!!active}
                  onClick={(e) => {
                    const tr = e.currentTarget.closest('tr')
                    setActive(row.project)
                    edit(row.limit)
                    report('')
                    requestAnimationFrame(() => tr?.querySelector('input')?.focus())
                  }}
                >
                  编辑
                </Button>
              ),
          },
        ]}
      />
      <Message tone="success">{notice}</Message>
    </div>
  )
}

const portalSystems: {
  name: string
  icon: IconProps['name']
  purpose: string
  entries: NavigationLink[]
}[] = [
  {
    name: '交付',
    icon: 'Box',
    purpose: '准备、审批和发布版本',
    entries: [
      { label: '发布单', icon: 'Inbox', href: '#/releases' },
      { label: '制品', icon: 'Layers', href: '#/artifacts' },
      { label: '发布策略', icon: 'GitPullRequestArrow', href: '#/policies', hidden: true },
    ],
  },
  {
    name: '质量',
    icon: 'ShieldCheck',
    purpose: '核对测试结果，跟进缺陷',
    entries: [
      { label: '测试报告', icon: 'FileCheck2', href: '#/reports' },
      { label: '缺陷', icon: 'ShieldAlert', href: '#/defects' },
    ],
  },
  {
    name: '运行',
    icon: 'Activity',
    purpose: '查看服务状态，处理告警',
    entries: [
      { label: '服务', icon: 'Network', href: '#/services' },
      { label: '告警', icon: 'Bell', href: '#/alerts' },
      { label: '日志查询', icon: 'FileSearch', href: 'https://example.com/logs', external: true },
    ],
  },
  {
    name: '知识库',
    icon: 'BookOpen',
    purpose: '规范、手册和常见问题',
    entries: [{ label: '知识库', href: 'https://example.com/docs', external: true }],
  },
]
const portalTodos = [
  {
    href: '#/releases/R-204',
    title: '批准 payments-api 发布到生产',
    status: '待审批',
    from: '周知遥',
    time: '10:24',
  },
  {
    href: '#/releases/R-203',
    title: '批准 web-console 发布到预发布',
    status: '待审批',
    from: '陈砚',
    time: '09:40',
  },
  {
    href: '#/reports/T-88',
    title: '确认 auth-service 的 2 条失败用例',
    status: '待确认',
    from: '自动测试',
    time: '10:36',
  },
  {
    href: '#/alerts/E-52',
    title: '处理 payments-api 的延迟告警',
    status: '待处理',
    from: '监控',
    time: '10:31',
  },
]
// 示例里没有路由。接入项目后删掉它，由路由处理页面里的链接。
const useLinks = (root: RefObject<HTMLElement | null>, visit: (href: string) => void) =>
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
export function PortalHome({ offline }: { offline?: string }) {
  // 侧栏、首页卡片和搜索读同一份 portalSystems，入口只维护一次。
  const [page, open] = useState('#/home')
  const [query, search] = useState<string>()
  // 没有取到待办的系统。它的入口和其他系统照常使用。
  const [failed, setFailed] = useState(offline)
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const visit = (href: string) => {
    open(href)
    search(undefined)
    // 换了整页后，从标题开始阅读。
    requestAnimationFrame(() => root.current?.querySelector('h1')?.focus())
  }
  useLinks(root, visit)
  // 搜索框上写着 ⌘K，快捷键要一起接上。
  useEffect(() => {
    const doc = root.current!.ownerDocument
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      // 已经打开的对话框、抽屉或菜单不会被打断。
      if (!doc.querySelector('dialog[open], [role=menu]')) search('')
    }
    doc.addEventListener('keydown', onKey)
    return () => doc.removeEventListener('keydown', onKey)
  }, [])
  // 权限由服务端判断，这里只决定显示什么。
  const systems = portalSystems
    .map((system) => {
      const missing = system.name === failed
      const todosIn = ({ href }: NavigationLink) =>
        missing ? [] : portalTodos.filter((todo) => todo.href.startsWith(href + '/'))
      const shown = system.entries.filter((entry) => !entry.hidden)
      const entries = shown.map((entry) => ({ ...entry, count: todosIn(entry).length }))
      return { ...system, missing, entries, todos: entries.flatMap(todosIn) }
    })
    .filter(({ entries }) => entries.length > 0)
  const pages = systems.flatMap(({ name, entries }) => entries.map((entry) => ({ ...entry, system: name })))
  const entry = pages.find(({ href }) => (page + '/').startsWith(href + '/'))
  // 从首页点进来的那一项已经选中，其余的在同一页继续处理。
  const records = entry ? portalTodos.filter(({ href }) => href.startsWith(entry.href + '/')) : []
  const record = records.find(({ href }) => href === page) ?? records[0]
  return (
    <div ref={root}>
      <AppShell
        workspace="星河研发"
        account={{ name: '林宁', initials: 'LN', role: '研发经理' }}
        defaultCollapsed={false}
        currentHref={page}
        onNavigate={visit}
        onHome={() => visit('#/home')}
        onSearch={() => search('')}
        onSwitch={() => visit('#/admin')}
        navigation={[
          { label: '概览', icon: 'House', href: '#/home' },
          // 只有一个入口的系统不建分组，排在分组前面。
          ...systems
            .filter(({ entries }) => entries.length === 1)
            .map(({ name, icon, entries }) => ({ ...entries[0], label: name, icon })),
          ...systems
            .filter(({ entries }) => entries.length > 1)
            .map(({ name, icon, entries }) => ({ label: name, icon, children: entries, defaultOpen: true })),
        ]}
      >
        {page === '#/home' ? (
          <>
            <PageHeader title="概览" desc="进入各个系统，或处理分配给你的事项。" />
            <Grid columns={2} minWidth={300} gap={20}>
              {systems.map(({ name, icon, purpose, entries, todos, missing }) => (
                <Card
                  key={name}
                  icon={<Icon name={icon} size={22} />}
                  title={name}
                  description={purpose}
                  headingLevel={2}
                  footer={
                    // 没有待办的系统不留空栏。
                    (missing || todos.length > 0) && (
                      <>
                        <Flex justify="space-between">
                          待我处理
                          {missing ? (
                            <Button
                              size="sm"
                              variant="quiet"
                              aria-label={'重试，' + name}
                              onClick={(event) => {
                                const row = event.currentTarget.parentElement
                                setFailed(undefined)
                                // 取到后，焦点停在原来的位置。
                                requestAnimationFrame(() => row?.querySelector('a')?.focus())
                              }}
                            >
                              <Icon name="RefreshCw" size={14} />
                              重试
                            </Button>
                          ) : (
                            <Link
                              size="sm"
                              variant="quiet"
                              href={entries.find(({ count }) => count)!.href}
                              aria-label={'全部 ' + todos.length + ' 项，' + name}
                            >
                              全部 {todos.length} 项
                              <Icon name="ChevronRight" size={14} />
                            </Link>
                          )}
                        </Flex>
                        <RecordList
                          label={name + '里待我处理的事项'}
                          items={todos.slice(0, 1).map((item) => ({
                            id: item.href,
                            title: item.title,
                            href: item.href,
                            action: <Status tone="waiting" label={item.status} />,
                          }))}
                          empty={<Typography>没有取到待办，入口仍可打开。</Typography>}
                        />
                      </>
                    )
                  }
                >
                  <Space gap={8}>
                    {entries.map((item) =>
                      item.external ? (
                        <Link
                          key={item.href}
                          size="sm"
                          variant="secondary"
                          href={item.href}
                          target="_blank"
                          rel="noopener"
                          title="在新标签页打开"
                        >
                          {entries.length === 1 && '打开'}
                          {item.label}
                          <Icon name="ArrowUpRight" size={14} />
                        </Link>
                      ) : (
                        <Link key={item.href} size="sm" variant="secondary" href={item.href}>
                          {item.label}
                        </Link>
                      ),
                    )}
                  </Space>
                </Card>
              ))}
            </Grid>
          </>
        ) : (
          <>
            <PageHeader
              title={entry?.label ?? '管理后台'}
              tag={<Badge label="待处理" count={records.length} subtle />}
            />
            {record ? (
              <RecordBrowser
                label={entry?.label + '列表'}
                panelLabel={entry?.label + '摘要'}
                items={records.map((item) => ({
                  id: item.href,
                  title: item.title,
                  subtitle: item.from,
                  meta: item.time,
                  status: item.status,
                  tone: 'waiting',
                }))}
                value={record.href}
                onChange={open}
              >
                <Status tone="waiting" label={record.status} />
                <h2>{record.title}</h2>
                <Descriptions
                  variant="rows"
                  items={[
                    { label: '编号', value: record.href.split('/').pop() },
                    { label: '来自', value: record.from },
                    { label: '时间', value: '今天 ' + record.time },
                  ]}
                />
              </RecordBrowser>
            ) : (
              <EmptyState title="暂无记录" />
            )}
          </>
        )}
      </AppShell>
      <Dialog
        open={query !== undefined}
        title="搜索页面"
        initialFocus={input}
        onClose={() => search(undefined)}
      >
        <CommandSearch
          inputRef={input}
          label="页面或系统名称"
          hideLabel
          placeholder="输入页面或系统名称"
          value={query ?? ''}
          onChange={search}
          items={pages
            .filter((item) => (item.system + item.label).includes(query?.trim() ?? ''))
            .map((item) => ({
              id: item.href,
              label: item.label,
              detail: item.external ? item.system + ' · 在新标签页打开' : item.system,
            }))}
          onSelect={(href) => {
            if (!pages.find((item) => item.href === href)?.external) return visit(href)
            search(undefined)
            root.current?.ownerDocument.defaultView?.open(href, '_blank', 'noopener')
          }}
        />
      </Dialog>
    </div>
  )
}

const savedNavigation: {
  id: string
  parent?: string
  label: string
  short?: string
  icon: IconProps['name']
  href?: string
  adminOnly?: boolean
}[] = [
  { id: 'home', label: '概览', icon: 'House', href: '/' },
  { id: 'billing', label: '费用报表', icon: 'FileText', href: 'https://example.com/billing' },
  { id: 'delivery', label: '交付', icon: 'Box' },
  { id: 'releases', parent: 'delivery', label: '发布单', icon: 'Inbox', href: '/releases' },
  { id: 'artifacts', parent: 'delivery', label: '制品', icon: 'Layers', href: '/artifacts' },
  {
    id: 'policies',
    parent: 'delivery',
    label: '发布策略',
    icon: 'GitPullRequestArrow',
    href: '/policies',
    adminOnly: true,
  },
  { id: 'environments', parent: 'delivery', label: '环境', icon: 'Globe' },
  {
    id: 'staging',
    parent: 'environments',
    label: '预发布',
    icon: 'TestTubeDiagonal',
    href: '/environments/staging',
  },
  {
    id: 'production',
    parent: 'environments',
    label: '生产',
    icon: 'Globe',
    href: '/environments/production',
  },
  { id: 'quality', label: '质量', icon: 'ShieldCheck' },
  { id: 'reports', parent: 'quality', label: '测试报告', icon: 'FileCheck2', href: '/reports' },
  { id: 'defects', parent: 'quality', label: '缺陷', icon: 'ShieldAlert', href: '/defects' },
]
const navigationIcons: [IconProps['name'], string][] = [
  ['Inbox', '收件箱'],
  ['Layers', '图层'],
  ['Box', '包裹'],
  ['GitPullRequestArrow', '合并请求'],
  ['TestTubeDiagonal', '试管'],
  ['Globe', '地球'],
  ['ShieldCheck', '盾牌'],
  ['ShieldAlert', '警示盾牌'],
  ['FileCheck2', '检查单'],
  ['FileText', '文档'],
  ['Folder', '文件夹'],
  ['Activity', '脉搏'],
  ['Bell', '铃铛'],
  ['Users', '人员'],
  ['KeyRound', '钥匙'],
]
const adminNavigation: NavigationItem[] = [
  { label: '概览', icon: 'House', href: '#/overview' },
  { label: '导航配置', icon: 'SlidersHorizontal', href: '#/navigation' },
  { label: '成员', icon: 'Users', href: '#/members' },
  { label: '访问密钥', icon: 'KeyRound', href: '#/keys' },
  { label: '审计日志', icon: 'FileClock', href: '#/audit' },
]
export function NavigationSettings({ start = '#/navigation' }: { start?: string }) {
  // 每个入口存一行。有 href 的是页面，没有的是分组，parent 记录它在哪个分组里。
  const [saved, setSaved] = useState(savedNavigation)
  // 改动先留在这里，切换入口不会丢。接入项目后，关闭页面前也要用 beforeunload 提醒。
  const [rows, setRows] = useState(saved)
  const [page, open] = useState(start)
  const [asking, ask] = useState(false)
  const [checked, check] = useState(false)
  const [notice, notify] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const name = useRef<HTMLInputElement>(null)
  const address = useRef<HTMLInputElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => notify(''), 3300)
    return () => clearTimeout(timer)
  }, [notice])
  const list = '#/navigation'
  const entry = rows.find((row) => page === list + '/' + row.id)
  type Row = (typeof rows)[number]
  const isPage = (row: Row) => row.href !== undefined
  const nameOf = (row?: Row) => row?.label.trim() || '未命名'
  // 同一层先排页面，再排分组，侧栏按这个顺序显示。
  const inside = (all: Row[], parent?: string) => {
    const peers = all.filter((row) => row.parent === parent)
    return [...peers.filter(isPage), ...peers.filter((row) => !isPage(row))]
  }
  const groupsIn = (parent?: string) => inside(rows, parent).filter((row) => !isPage(row))
  const pathOf = (id?: string): string => {
    const row = [...rows, ...saved].find((item) => item.id === id)
    return row ? (row.parent ? pathOf(row.parent) + ' / ' : '') + nameOf(row) : '不分组'
  }
  const visit = (href: string) => {
    open(href)
    // 换了整页后，从标题开始阅读。
    requestAnimationFrame(() => root.current?.querySelector('h1')?.focus())
  }
  useLinks(root, visit)

  // 两个入口重复时，只标出这次改动的那一个。
  const repeated = (row: Row, same: (other: Row) => boolean) =>
    saved.includes(row) ? undefined : rows.find((other) => other !== row && same(other))
  const labelError = (row: Row) => {
    if (!row.label.trim()) return '请填写名称。'
    if (repeated(row, (other) => other.parent === row.parent && nameOf(other) === nameOf(row)))
      return '同一组里已有这个名称。'
  }
  const hrefError = (row: Row) => {
    if (row.href === undefined) return
    if (!row.href) return '请填写地址。'
    if (!/^\/(?![/\\])\S*$/.test(row.href) && !(/^https:\/\/\S+$/.test(row.href) && URL.canParse(row.href)))
      return '请填写以 / 开头的路径，或完整的 https:// 地址。'
    const used = repeated(row, (other) => other.href === row.href)
    if (used) return '「' + nameOf(used) + '」已经使用这个地址。'
  }
  const wrong = rows.filter((row) => labelError(row) || hrefError(row))

  // 逐项列出还没保存的修改，保存前可以核对。
  const facts = (row: Row): [string, string | undefined][] => [
    ['名称', row.label],
    ['所属分组', pathOf(row.parent)],
    ['图标', navigationIcons.find(([icon]) => icon === row.icon)?.[1]],
    ['短名', row.short],
    ['地址', row.href],
    ['可见范围', row.adminOnly ? '仅管理员' : '所有成员'],
  ]
  const place = (row: Row) => [pathOf(row.parent), row.href].filter(Boolean).join(' · ')
  const changes = [
    ...rows.flatMap((row) => {
      const old = saved.find((item) => item.id === row.id)
      if (!old) return [{ id: row.id, label: nameOf(row), from: '没有', to: place(row) }]
      return facts(old).flatMap(([label, from], index) => {
        const to = facts(row)[index][1]
        return from === to ? [] : [{ id: row.id + label, label: old.label + '的' + label, from, to }]
      })
    }),
    ...saved
      .filter((old) => !rows.some((row) => row.id === old.id))
      .map((old) => ({ id: old.id, label: old.label, from: place(old), to: '删除' })),
    // 除去新增、删除和移走的，其余入口的先后变了才算调整顺序。
    ...[undefined, ...saved.filter((row) => !isPage(row)).map((row) => row.id)].flatMap((parent) => {
      const order = (all: Row[], others: Row[]) =>
        inside(all, parent)
          .filter((row) => others.some((other) => other.id === row.id && other.parent === parent))
          .map((row) => nameOf(rows.find((item) => item.id === row.id)))
          .join('、')
      const from = order(saved, rows)
      const to = order(rows, saved)
      const label = (parent ? pathOf(parent) : '第一级') + '的顺序'
      return from === to ? [] : [{ id: 'order-' + parent, label, from, to }]
    }),
  ]
  const changed = changes.length > 0

  const add = () => {
    // 上一个还空着就接着填，不会留下几个空入口。
    const blank = rows.find((row) => !row.label && !row.href && !saved.some((old) => old.id === row.id))
    const id = blank?.id ?? 'new-' + Date.now()
    const parent = entry && (isPage(entry) ? entry.parent : entry.id)
    if (!blank) setRows([...rows, { id, parent, label: '', icon: 'FileText', href: '' }])
    visit(list + '/' + id)
  }
  const save = () => {
    const [first] = wrong
    check(!!first)
    if (!first) {
      setSaved(rows)
      notify('导航已保存。')
      return visit(page)
    }
    // 停在第一个要改的入口，把要改的字段移到屏幕中间。
    open(list + '/' + first.id)
    requestAnimationFrame(() => {
      const field = (labelError(first) ? name : address).current
      field?.focus()
      field?.scrollIntoView({ block: 'center' })
    })
  }
  const discard = () => {
    ask(false)
    check(false)
    setRows(saved)
    visit(list)
  }

  const nodes = (parent?: string): TreeNode[] =>
    inside(rows, parent).map((row) => ({
      value: row.id,
      label: nameOf(row),
      // 和侧栏一样，页面带图标，分组不带。
      icon: isPage(row) && <Icon name={row.icon} size={16} />,
      // 概览固定在第一个，不能修改或删除。
      disabled: row.id === 'home',
      suffix:
        row.id === 'home' ? (
          '固定'
        ) : wrong.includes(row) ? (
          <Status tone="negative" label={row.label && row.href !== '' ? '需修改' : '待填写'} />
        ) : (
          row.adminOnly && '仅管理员'
        ),
      children: isPage(row) ? undefined : nodes(row.id),
    }))
  const tree = (
    <Tree
      label="全部入口"
      items={nodes()}
      value={entry?.id ?? ''}
      onChange={(id) => (entry ? open : visit)(list + '/' + id)}
      defaultExpanded={rows.map((row) => row.id)}
      controls={entry && 'navigation-entry'}
    />
  )
  // 拼成 AppShell 需要的 navigation。预览里不会打开链接，用 id 代替地址，没填完的入口也能显示。
  const pagesIn = (parent?: string) =>
    inside(rows, parent)
      .filter(isPage)
      .map((row) => ({
        label: nameOf(row),
        icon: row.icon,
        href: '#' + row.id,
        external: row.href?.startsWith('https://'),
        hidden: row.adminOnly,
      }))
  const navigation: NavigationItem[] = [
    ...pagesIn(),
    ...groupsIn().map((group) => ({
      label: nameOf(group),
      short: group.short,
      icon: group.icon,
      children: [
        ...pagesIn(group.id),
        ...groupsIn(group.id).map((title) => ({ label: nameOf(title), children: pagesIn(title.id) })),
      ],
    })),
  ]
  // 编辑分组时，标出里面的第一个页面。
  const firstPage = (row?: Row): Row | undefined =>
    row && !isPage(row) ? firstPage(inside(rows, row.id)[0]) : row
  const names = (all: Row[]) => all.map(nameOf).join('、') || '没有'
  const table = <ChangeSummary caption="未保存的修改" hideCaption fieldLabel="入口" rows={changes} />
  const preview = (
    <Card
      divided
      headingLevel={2}
      title={changed ? '变更预览' : '成员看到的导航'}
      extra="普通成员"
      footer={changed && '保存后，成员下次打开页面时看到新的导航。'}
    >
      <Grid columns={2} minWidth={290} gap={20}>
        <NavigationPreview
          label="普通成员看到的导航"
          navigation={navigation}
          currentHref={'#' + (entry ? firstPage(entry)?.id : 'home')}
        />
        {wrong.length > 0 ? (
          <Typography>填好「{nameOf(wrong[0])}」后，在这里核对修改。</Typography>
        ) : changed ? (
          table
        ) : (
          !entry && (
            <Descriptions
              variant="rows"
              label="这份导航"
              items={[
                { label: '仅管理员可见', value: names(rows.filter((row) => row.adminOnly)) },
                {
                  label: '在新标签页打开',
                  value: names(rows.filter((row) => row.href?.startsWith('https://'))),
                },
                {
                  label: '上次保存',
                  value: saved === savedNavigation ? '林宁 · 12 月 26 日 16:40' : '林宁 · 刚刚',
                },
              ]}
            />
          )
        )}
      </Grid>
    </Card>
  )
  const frame = (content: ReactNode) => (
    <div ref={root}>
      <AppShell
        admin
        workspace="星河研发"
        account={{ name: '林宁', initials: 'LN', role: '管理员' }}
        navigation={adminNavigation}
        currentHref={page}
        onNavigate={visit}
        onHome={() => visit('#/overview')}
        onSwitch={() => visit('#/workbench')}
        feedback={
          <Message floating tone="success">
            {notice}
          </Message>
        }
      >
        {content}
      </AppShell>
      <Dialog
        open={asking}
        title={'放弃 ' + changes.length + ' 项修改？'}
        description="所有入口恢复为上次保存的样子。"
        initialFocus={cancel}
        onClose={() => ask(false)}
        footer={
          <>
            <Button ref={cancel} onClick={() => ask(false)}>
              取消
            </Button>
            <Button variant="danger" onClick={discard}>
              确认放弃
            </Button>
          </>
        }
      >
        {table}
      </Dialog>
    </div>
  )
  if (!page.startsWith(list))
    return frame(
      <>
        <PageHeader title={adminNavigation.find((item) => item.href === page)?.label ?? '工作台'} />
        <EmptyState title="暂无记录" />
      </>,
    )
  // 窄屏放不下两列，从返回链接进入这一页选择入口。
  if (!entry)
    return frame(
      <>
        <PageHeader
          title="导航配置"
          tag={
            <>
              <Badge label="入口" count={rows.length} subtle />
              {changed && <Status tone="waiting" label={changes.length + ' 项未保存'} />}
            </>
          }
          tools={
            <>
              {changed && (
                <Button aria-haspopup="dialog" onClick={() => ask(true)}>
                  放弃修改
                </Button>
              )}
              <Button variant={changed ? 'secondary' : 'primary'} onClick={add}>
                <Icon name="Plus" size={17} />
                新增入口
              </Button>
              {changed && (
                <Button variant="primary" onClick={save}>
                  保存导航
                </Button>
              )}
            </>
          }
        />
        <Flex gap={24} align="stretch">
          <div style={{ flex: '37 1 310px', minWidth: 0 }}>{tree}</div>
          <div style={{ flex: '63 1 480px', minWidth: 0 }}>{preview}</div>
        </Flex>
      </>,
    )

  const old = saved.find((row) => row.id === entry.id)
  const kind = isPage(entry) ? '页面' : '分组'
  const change = (next: Partial<Row>) =>
    setRows(rows.map((row) => (row === entry ? { ...row, ...next } : row)))
  // 换了分组，就排到那一组的最后。
  const regroup = (parent?: string) => setRows([...rows.filter((row) => row !== entry), { ...entry, parent }])
  // 导航最多分两层，里面还有分组的不能再移进别的分组。
  const full = !isPage(entry) && groupsIn(entry.id).length > 0
  const choices = groupsIn()
    .flatMap((group) => (isPage(entry) ? [group, ...groupsIn(group.id)] : [group]))
    .filter((group) => group !== entry)
  const peers = inside(rows, entry.parent).filter((row) => isPage(row) === isPage(entry))
  const moveAfter = (id: string) => {
    const rest = rows.filter((row) => row !== entry)
    const at = rest.findIndex((row) => row.id === id) + 1
    setRows([...rest.slice(0, at), entry, ...rest.slice(at)])
  }
  // 删除分组时，里面的页面一起删除。
  const gone = (row: Row): boolean => row === entry || rows.some((up) => up.id === row.parent && gone(up))
  const lost = rows.filter((row) => row !== entry && isPage(row) && gone(row)).length
  return frame(
    <DetailLayout
      header={{
        back: ['导航配置', list],
        title: old ? '编辑' + kind : '新增入口',
        desc: old && (
          <>
            <Space>
              {(isPage(entry) || !entry.parent) && <Icon name={entry.icon} size={17} />}
              {old.label}
            </Space>
            {old.parent && <span>{pathOf(old.parent)}</span>}
            {old.href && <span>{old.href}</span>}
          </>
        ),
        tools: (
          <Popconfirm
            label={'删除' + kind}
            question={'删除「' + nameOf(entry) + '」' + (lost ? '和里面的 ' + lost + ' 个页面？' : '？')}
            confirmLabel="删除"
            onConfirm={() => {
              setRows(rows.filter((row) => !gone(row)))
              visit(list)
            }}
          />
        ),
      }}
      context={
        <Space vertical gap={12}>
          <Flex justify="space-between">
            <Typography as="h2">导航配置</Typography>
            <IconButton size="sm" variant="secondary" label="新增入口" onClick={add}>
              <Icon name="Plus" size={16} />
            </IconButton>
          </Flex>
          {tree}
        </Space>
      }
    >
      <div id="navigation-entry">
        <FormPreviewLayout
          label="入口设置"
          status={
            <Status
              tone={changed ? 'waiting' : 'neutral'}
              label={changed ? changes.length + ' 项未保存' : '尚未修改'}
            />
          }
          submitLabel="保存导航"
          submitDisabled={!changed}
          onSubmit={save}
          cancelLabel={changed ? '放弃修改' : '取消'}
          onCancel={() => (changed ? ask(true) : visit(list))}
          previewLabel="导航预览"
          preview={preview}
        >
          {!old && (
            <Radio
              label="类型"
              value={isPage(entry) ? 'page' : 'group'}
              onChange={(type) =>
                change(
                  type === 'page'
                    ? { icon: 'FileText', href: '' }
                    : { icon: 'Folder', href: undefined, parent: undefined, adminOnly: undefined },
                )
              }
              options={[
                { value: 'page', label: '页面', description: '点击后打开一个地址。' },
                { value: 'group', label: '分组', description: '收纳几个页面，点击后展开或收起。' },
              ]}
            />
          )}
          <Grid columns={2} minWidth={180} gap={16}>
            <Field
              ref={name}
              label="名称"
              maxLength={8}
              value={entry.label}
              error={checked || entry.label ? labelError(entry) : undefined}
              onChange={(event) => change({ label: event.currentTarget.value })}
            />
            <SelectField
              label="所属分组"
              hint={full ? '里面还有分组，不能移动。' : undefined}
              disabled={full}
              value={entry.parent ?? ''}
              onChange={(event) => regroup(event.currentTarget.value || undefined)}
            >
              <option value="">不分组</option>
              {choices.map((group) => (
                <option key={group.id} value={group.id}>
                  {pathOf(group.id)}
                </option>
              ))}
            </SelectField>
            {(isPage(entry) || !entry.parent) && (
              <SelectField
                label="图标"
                value={entry.icon}
                onChange={(event) => change({ icon: event.currentTarget.value as IconProps['name'] })}
              >
                {navigationIcons.map(([icon, label]) => (
                  <option key={icon} value={icon}>
                    {label}
                  </option>
                ))}
              </SelectField>
            )}
            {!isPage(entry) && !entry.parent && (
              <Field
                label="短名"
                hint="导航收起后写在图标下面。"
                placeholder={entry.label.slice(0, 3)}
                maxLength={3}
                value={entry.short ?? ''}
                onChange={(event) => change({ short: event.currentTarget.value || undefined })}
              />
            )}
            <SelectField
              label="顺序"
              value={peers[peers.indexOf(entry) - 1]?.id ?? ''}
              onChange={(event) => moveAfter(event.currentTarget.value)}
            >
              {peers[0].id !== 'home' && <option value="">排在最前</option>}
              {peers
                .filter((row) => row !== entry)
                .map((row) => (
                  <option key={row.id} value={row.id}>
                    {'在「' + nameOf(row) + '」后面'}
                  </option>
                ))}
            </SelectField>
          </Grid>
          {isPage(entry) && (
            <>
              <Field
                ref={address}
                label="地址"
                hint="以 https:// 开头的地址属于其他系统，在新标签页打开。"
                value={entry.href}
                error={checked || entry.href ? hrefError(entry) : undefined}
                onChange={(event) => change({ href: event.currentTarget.value.trim() })}
              />
              <Radio
                label="可见范围"
                value={entry.adminOnly ? 'admin' : 'all'}
                onChange={(value) => change({ adminOnly: value === 'admin' || undefined })}
                options={[
                  { value: 'all', label: '所有成员', description: '登录后就能在侧栏看到。' },
                  { value: 'admin', label: '仅管理员', description: '其他成员的侧栏不显示。' },
                ]}
              />
            </>
          )}
        </FormPreviewLayout>
      </div>
    </DetailLayout>,
  )
}
