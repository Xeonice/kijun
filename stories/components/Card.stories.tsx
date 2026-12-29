import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card, Flex, Icon, Link, RecordList, Space, Status, Tag } from '../../src/system'
import { guidance } from '../guidance'
import { expect } from 'storybook/test'

/** 把同一对象的标题、关键信息与动作组织在一起。 */
const meta = {
  id: 'kijun-card',
  title: '数据展示/Card 卡片',
  component: Card,
  tags: ['autodocs'],
  parameters: guidance('Card'),
  args: {
    title: 'payments-api',
    extra: <Tag>生产</Tag>,
    children: '最近一次部署已完成，全部检查通过。',
    compact: false,
  },
} satisfies Meta<typeof Card>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: '基本用法',
  play: async ({ canvas }) => {
    await expect(canvas.getByText('生产')).toBeVisible()
  },
}
export const Alternative: Story = { name: '紧凑布局', args: { compact: true, footer: '更新于 10:24' } }
export const WithIcon: Story = {
  name: '图标和说明',
  args: {
    icon: <Icon name="Box" size={22} />,
    title: '交付',
    headingLevel: 2,
    description: '准备、审批和发布版本',
    extra: undefined,
    children: (
      <Space>
        <Link size="sm" variant="secondary" href="#releases">
          发布单
        </Link>
        <Link size="sm" variant="secondary" href="#artifacts">
          制品
        </Link>
      </Space>
    ),
    footer: (
      <>
        <Flex justify="space-between">
          待我处理
          <Link size="sm" variant="quiet" href="#releases">
            全部 2 项
            <Icon name="ChevronRight" size={14} />
          </Link>
        </Flex>
        <RecordList
          label="待我处理"
          items={[
            {
              id: 'R-204',
              title: '批准 payments-api 发布到生产',
              href: '#R-204',
              action: <Status tone="waiting" label="待审批" />,
            },
          ]}
        />
      </>
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: '交付' })).toBeVisible()
    await expect(canvas.getByText('准备、审批和发布版本')).toBeVisible()
    // 图标只作装饰，读屏从标题读起。
    await expect(canvas.queryByRole('img')).toBeNull()
  },
}
export const Divided: Story = {
  name: '页面里的一块内容',
  args: {
    divided: true,
    title: '发布前检查',
    headingLevel: 2,
    extra: '3 项通过',
    children: (
      <RecordList
        label="发布前检查"
        items={[
          {
            id: 'unit',
            title: '单元测试',
            description: '412 条用例',
            action: <Status tone="positive" label="通过" />,
          },
          {
            id: 'regression',
            title: '回归测试',
            description: '预发布环境，186 条用例',
            action: <Status tone="positive" label="通过" />,
          },
          {
            id: 'image',
            title: '镜像扫描',
            description: '没有高危漏洞',
            action: <Status tone="positive" label="通过" />,
          },
        ]}
      />
    ),
    footer: '批准前，任意一项变为失败都会撤回发布单。',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: '发布前检查' })).toBeVisible()
    await expect(canvas.getByText('3 项通过')).toBeVisible()
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3)
  },
}
