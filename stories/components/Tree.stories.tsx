import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button, Icon, Space, SplitView, Status, Tree } from '../../src/system'
import { guidance } from '../guidance'
import { expect } from 'storybook/test'

/** 浏览和选择有明确父子关系的资源。 */
const meta = {
  id: 'kijun-tree',
  title: '数据展示/Tree 树形控件',
  component: Tree,
  tags: ['autodocs'],
  parameters: guidance('Tree'),
  args: {
    label: '项目树',
    items: [
      {
        label: '研发',
        value: 'dev',
        children: [
          { value: 'payments', label: '支付服务' },
          { value: 'auth', label: '认证服务' },
        ],
      },
      { label: '运营', value: 'ops', children: [{ label: '管理后台', value: 'admin' }] },
    ],
    defaultValue: 'payments',
  },
} satisfies Meta<typeof Tree>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: '基本用法',
  play: async ({ canvas, userEvent }) => {
    const leaf = canvas.getByRole('treeitem', { name: '支付服务' })
    leaf.focus()
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await expect(canvas.getByRole('treeitem', { name: '认证服务' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(canvas.getByRole('treeitem', { name: '研发' })).toHaveAttribute('aria-expanded', 'false')
  },
}
export const Alternative: Story = { name: '全部收起', args: { defaultValue: '' } }
export const Detailed: Story = {
  name: '选中后显示详情',
  args: {
    label: '服务目录',
    items: [
      {
        value: 'trade',
        label: '交易',
        children: [
          { value: 'orders', label: 'orders-api', icon: <Icon name="Box" size={16} /> },
          { value: 'refunds', label: 'refunds-worker', icon: <Icon name="Box" size={16} />, suffix: '只读' },
        ],
      },
      {
        value: 'identity',
        label: '账户',
        children: [
          {
            value: 'sessions',
            label: 'sessions-api',
            icon: <Icon name="Box" size={16} />,
            suffix: <Status tone="negative" label="异常" />,
          },
          { value: 'profiles', label: 'profiles-api', icon: <Icon name="Box" size={16} /> },
        ],
      },
      { value: 'shared', label: '公共配置', icon: <Icon name="Settings2" size={16} />, suffix: '3 项' },
    ],
    defaultValue: undefined,
    value: 'orders',
    controls: 'service-panel',
  },
  render: (args) => {
    const [value, select] = useState(args.value)
    const node = args.items.flatMap((item) => [item, ...(item.children ?? [])]).find((x) => x.value === value)
    return (
      <SplitView
        label="服务信息"
        panelId={args.controls}
        queue={<Tree {...args} value={value} onChange={select} />}
      >
        <h2>{node?.label}</h2>
        <p>{node?.children ? node.children.length + ' 个服务' : '过去 24 小时有 1 个服务异常。'}</p>
        <Space>
          <Button onClick={() => select('sessions')}>定位到异常服务</Button>
        </Space>
      </SplitView>
    )
  },
  play: async ({ canvas, userEvent }) => {
    const item = (name: string) => canvas.getByRole('treeitem', { name })
    const panel = canvas.getByRole('region', { name: '服务信息' })
    await expect(panel).toHaveTextContent('orders-api')
    await expect(canvas.queryByRole('treeitem', { name: 'sessions-api 异常' })).toBeNull()
    await userEvent.click(canvas.getByRole('button', { name: '定位到异常服务' }))
    await expect(item('sessions-api 异常')).toHaveAttribute('aria-selected', 'true')
    await expect(item('sessions-api 异常')).toHaveAttribute('aria-controls', panel.id)
    await expect(panel).toHaveTextContent('sessions-api')
    // 用户收起的分支不会自己展开。
    item('sessions-api 异常').focus()
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(item('账户')).toHaveFocus()
    await expect(item('账户')).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(canvas.getByText('只读'))
    await expect(item('refunds-worker 只读')).toHaveAttribute('aria-selected', 'true')
    await expect(item('账户')).toHaveAttribute('aria-expanded', 'false')
  },
}
