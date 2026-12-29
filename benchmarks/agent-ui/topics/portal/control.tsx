// The maintainers' own answer. It shows that every check of this topic can pass, and test_portal.mjs
// breaks it on purpose to show that each check can fail. Participants never receive this file.
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  AppShell,
  Button,
  Card,
  Flex,
  Grid,
  Icon,
  Link,
  PageHeader,
  Space,
  Status,
  Typography,
  type IconProps,
  type NavigationItem,
} from '@douglas-agent/kijun'
import '@douglas-agent/kijun/kijun.css'
import { fetchStatus, systems, type Status as Reading, type System } from './service'

const icons: Record<string, IconProps['name']> = {
  教学: 'BookOpen',
  场馆: 'Box',
  后勤: 'SlidersHorizontal',
  图书: 'FileText',
}
const navigation: NavigationItem[] = [
  { label: '首页', icon: 'House', href: '#/' },
  ...[...new Set(systems.map((system) => system.domain))].map((domain) => ({
    label: domain,
    icon: icons[domain],
    children: systems
      .filter((system) => system.domain === domain)
      .flatMap((system) =>
        system.external
          ? [{ label: system.name, href: system.external, external: true }]
          : system.pages.map(({ name, address, allowed }) => ({
              label: name,
              href: address,
              hidden: !allowed,
            })),
      ),
  })),
]
// Read once before the first render. The frame then never appears and disappears again.
const embedded = new URLSearchParams(location.search).get('embedded') === '1'

function SystemCard({ system }: { system: System }) {
  const { id, external, pages } = system
  const [reading, show] = useState<Reading | 'loading' | 'failed'>('loading')
  useEffect(() => {
    let active = true
    fetchStatus(id).then(
      (value) => active && show(value),
      () => active && show('failed'),
    )
    return () => {
      active = false
    }
  }, [id])
  const retry = () => {
    show('loading')
    fetchStatus(id).then(show, () => show('failed'))
  }
  return (
    <Card
      icon={<Icon name={icons[system.domain]} size={22} />}
      title={system.name}
      description={system.summary}
      headingLevel={2}
      footer={
        <Flex justify="space-between">
          {reading === 'loading' ? (
            <Typography>正在读取状态</Typography>
          ) : reading === 'failed' ? (
            <>
              <Status tone="negative" label="读取失败" />
              <Button size="sm" variant="quiet" aria-label={'重试，' + system.name} onClick={retry}>
                重试
              </Button>
            </>
          ) : (
            <>
              <Status tone={reading.state === '正常' ? 'positive' : 'waiting'} label={reading.state} />
              <Typography>{reading.pending} 项待处理</Typography>
            </>
          )}
        </Flex>
      }
    >
      <Space gap={8}>
        {external ? (
          <Link
            size="sm"
            variant="secondary"
            href={external}
            target="_blank"
            rel="noopener"
            title="在新标签页打开"
          >
            打开{system.name}
          </Link>
        ) : (
          pages
            .filter((page) => page.allowed)
            .map((page) => (
              <Link key={page.id} size="sm" variant="secondary" href={page.address}>
                {page.name}
              </Link>
            ))
        )}
      </Space>
    </Card>
  )
}

function Application() {
  const [address, open] = useState(location.hash || '#/')
  useEffect(() => {
    const read = () => open(location.hash || '#/')
    addEventListener('hashchange', read)
    return () => removeEventListener('hashchange', read)
  }, [])
  const system = systems.find(({ pages }) => pages.some((page) => page.address === address))
  const page = system?.pages.find((item) => item.address === address)
  return (
    <AppShell
      workspace="校园服务"
      account={{ name: '教务员', role: '教务处' }}
      navigation={navigation}
      currentHref={address}
      embedded={embedded}
    >
      {page ? (
        <PageHeader title={page.name} desc={'属于' + system!.name + '，设计稿阶段先放占位。'} />
      ) : (
        <>
          <PageHeader title="校园服务台" desc="进入各个系统，或先看哪个系统在维护。" />
          <Grid columns={2} minWidth={300} gap={20}>
            {systems.map((item) => (
              <SystemCard key={item.id} system={item} />
            ))}
          </Grid>
        </>
      )}
    </AppShell>
  )
}

const mode = matchMedia('(prefers-color-scheme: dark)')
const sync = () => document.documentElement.setAttribute('data-theme', mode.matches ? 'dark' : 'light')
sync()
mode.addEventListener('change', sync)
createRoot(document.getElementById('root')!).render(<Application />)
