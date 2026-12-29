import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { sampleStack } from '../fixtures'
import { Icon, Menu } from '../../src/system'
import { guidance } from '../guidance'
import { expect, waitFor } from 'storybook/test'

/** 为顶栏、侧栏和资源目录提供同一种链接导航。 */
const meta = {
  id: 'kijun-menu',
  title: '导航/Menu 导航菜单',
  component: Menu,
  tags: ['autodocs'],
  parameters: guidance('Menu'),
  args: {
    label: '主导航',
    direction: 'row',
    items: [
      { href: '#home', label: '概览' },
      { href: '#tasks', label: '任务' },
      { href: '#usage', label: '用量' },
    ],
  },
  render: (args) => {
    const [href, visit] = useState('#tasks')
    return (
      <div style={sampleStack}>
        <Menu
          {...args}
          currentHref={href}
          onNavigate={(next, event) => {
            event.preventDefault()
            visit(next)
          }}
        />
        <div role="status">
          {href === '#home'
            ? '3 个项目 · 2 项待审批'
            : href === '#tasks'
              ? '修复支付回调 · 等待审批'
              : '过去 24 小时 · 18,240 Tokens'}
        </div>
      </div>
    )
  },
} satisfies Meta<typeof Menu>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: '基本用法',
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('link', { name: '任务' })).toHaveAttribute('aria-current', 'location')
    await userEvent.click(canvas.getByRole('link', { name: '用量' }))
    await expect(canvas.getByRole('link', { name: '用量' })).toHaveAttribute('aria-current', 'location')
    await expect(canvas.getByRole('status')).toHaveTextContent('18,240 Tokens')
  },
}
export const Alternative: Story = {
  name: '垂直导航',
  args: { direction: 'column', arrowNavigation: true },
  play: async ({ canvas, userEvent }) => {
    const [home, tasks, usage] = canvas.getAllByRole('link')
    tasks.focus()
    await userEvent.keyboard('{End}')
    await expect(usage).toHaveFocus()
    await expect(tasks).toHaveAttribute('aria-current', 'page')
    await userEvent.keyboard('{Home}')
    await expect(home).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    await expect(usage).toHaveAttribute('aria-current', 'page')
  },
}
export const Nested: Story = {
  name: '有下级的导航',
  args: {
    label: '项目设置',
    direction: 'column',
    arrowNavigation: true,
    items: [
      { href: '#general', label: '基本信息' },
      {
        label: '集成',
        children: [
          { href: '#webhooks', label: '事件通知' },
          { href: '#tokens', label: '访问令牌' },
        ],
      },
      {
        label: '安全',
        defaultOpen: true,
        children: [
          { href: '#members', label: '成员' },
          {
            label: '审计',
            children: [
              { href: '#audit', label: '操作记录' },
              { href: '#sign-ins', label: '异常登录', count: 2 },
            ],
          },
        ],
      },
    ],
  },
  render: (args) => {
    const [href, visit] = useState('#webhooks')
    return (
      <div style={{ width: 240 }}>
        <Menu
          {...args}
          currentHref={href}
          onNavigate={(next, event) => {
            event.preventDefault()
            visit(next)
          }}
        />
      </div>
    )
  },
  play: async ({ canvas, userEvent }) => {
    const group = (name: string) => canvas.getByRole('button', { name })
    const page = (name: string) => canvas.queryByRole('link', { name })
    await expect(page('事件通知')).toHaveAttribute('aria-current', 'page')
    await expect(group('集成')).toHaveAttribute('aria-expanded', 'true')
    await expect(group('安全')).toHaveAttribute('aria-expanded', 'true')
    // A group inside a group shows its pages from the start, one step further in.
    const left = (part: Element | null) => part!.getBoundingClientRect().left
    const nameOf = (row: HTMLElement) => row.querySelector('span')
    await expect(group('审计')).toHaveAttribute('aria-expanded', 'true')
    await expect(canvas.getByRole('group', { name: '审计' })).toContainElement(page('操作记录'))
    await expect(left(nameOf(group('审计')))).toBeCloseTo(left(nameOf(page('成员')!)), 0)
    await expect(left(nameOf(page('操作记录')!)) - left(nameOf(group('审计')))).toBeCloseTo(25, 0)
    // The pages of every group start on the same line, also where no further group follows.
    await expect(left(nameOf(page('访问令牌')!))).toBeCloseTo(left(nameOf(page('成员')!)), 0)
    // It folds on its own and then says how much it hides.
    await userEvent.click(group('审计'))
    await expect(page('操作记录')).toBeNull()
    await expect(page('成员')).toBeVisible()
    await expect(group('审计，2 项待处理')).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(group('审计，2 项待处理'))
    await userEvent.click(page('操作记录')!)
    await expect(page('操作记录')).toHaveAttribute('aria-current', 'page')
    await expect(page('事件通知')).toBeVisible()
    await userEvent.keyboard('{Home}{ArrowDown}')
    await expect(group('集成')).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(page('事件通知')).toBeNull()
    await userEvent.keyboard('{ArrowDown}{Enter}')
    // Closing a group keeps the page that is being read.
    await expect(group('安全，2 项待处理')).toHaveAttribute('aria-expanded', 'false')
    await expect(page('成员')).toBeNull()
    await expect(page('操作记录')).toHaveAttribute('aria-current', 'page')
    await userEvent.keyboard('{Enter}')
    await expect(page('异常登录，2 项待处理')).toBeVisible()
  },
}
export const Collapsed: Story = {
  name: '只显示图标',
  args: {
    label: '侧栏',
    direction: 'column',
    collapsed: true,
    items: [
      { href: '#overview', label: '概览', icon: <Icon name="House" size={18} /> },
      {
        label: '项目',
        icon: <Icon name="Folder" size={18} />,
        children: [
          { href: '#payments', label: 'payments-api', current: true },
          { href: '#console', label: 'web-console' },
        ],
      },
      { href: '#members', label: '成员', icon: <Icon name="Users" size={18} /> },
    ],
  },
  render: (args) => {
    const [href, visit] = useState('#payments')
    return (
      <div style={{ width: 40, minHeight: 200 }}>
        <Menu
          {...args}
          currentHref={href}
          onNavigate={(next, event) => {
            event.preventDefault()
            visit(next)
          }}
        />
      </div>
    )
  },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: '项目' })
    await expect(trigger).toHaveAttribute('aria-current', 'true')
    await userEvent.click(trigger)
    const list = canvas.getByRole('group', { name: '项目' })
    await waitFor(() =>
      expect(list.getBoundingClientRect().left).toBeGreaterThan(trigger.getBoundingClientRect().right),
    )
    await expect(canvas.getByRole('link', { name: 'payments-api' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(canvas.getByRole('link', { name: 'web-console' })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expect(trigger).toHaveFocus()
    await expect(list).not.toBeInTheDocument()
    await userEvent.keyboard('{ArrowRight}{ArrowLeft}')
    await expect(trigger).toHaveFocus()
    await userEvent.click(canvas.getByRole('link', { name: '成员' }))
    await expect(canvas.getByRole('link', { name: '成员' })).toHaveAttribute('aria-current', 'page')
    await expect(trigger).not.toHaveAttribute('aria-current')
  },
}
export const Row: Story = {
  name: '顶栏的下级',
  args: {
    items: [
      { href: '#home', label: '概览' },
      {
        label: '资源',
        children: [
          { href: '#usage', label: '用量' },
          { href: '#limits', label: '配额' },
        ],
      },
      { href: 'https://example.com/help', label: '帮助', external: true },
    ],
  },
  render: (args) => {
    const [href, visit] = useState('#home')
    return (
      <div style={{ minHeight: 160 }}>
        <Menu
          {...args}
          currentHref={href}
          onNavigate={(next, event) => {
            event.preventDefault()
            visit(next)
          }}
        />
      </div>
    )
  },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: '资源' })
    await userEvent.click(trigger)
    const list = canvas.getByRole('group', { name: '资源' })
    await waitFor(() =>
      expect(list.getBoundingClientRect().top).toBeGreaterThan(trigger.getBoundingClientRect().bottom),
    )
    await expect(canvas.getByRole('link', { name: '用量' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await expect(canvas.queryByRole('group', { name: '资源' })).toBeNull()
    await expect(trigger).toHaveFocus()
    await expect(trigger).toHaveAttribute('aria-current', 'true')
    await expect(canvas.getByRole('link', { name: /帮助/ })).toHaveAccessibleName('帮助 在新标签页打开')
  },
}
