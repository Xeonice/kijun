import type { Meta, StoryObj } from '@storybook/react-vite'
import { RecordList, Status, Tag } from '../../src/system'
import { guidance } from '../guidance'
import { expect } from 'storybook/test'

/** 顺序阅读少量带摘要或独立操作的资源。 */
const meta = {
  id: 'kijun-recordlist',
  title: '数据展示/RecordList 列表',
  component: RecordList,
  tags: ['autodocs'],
  parameters: guidance('RecordList'),
  args: {
    label: '构建记录',
    items: [
      { id: '716', title: 'payments-api', description: '构建完成 · 2 分钟前', action: <Tag>预览</Tag> },
      { id: '715', title: 'web-console', description: '已合并 · 12 分钟前' },
    ],
  },
} satisfies Meta<typeof RecordList>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: '基本用法',
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2)
  },
}
export const Alternative: Story = { name: '暂无记录', args: { items: [] } }
export const Linked: Story = {
  name: '整行进入详情',
  args: {
    label: '待我处理',
    items: [
      {
        id: 'R-204',
        title: '批准 payments-api 发布到生产',
        description: '张然 10 分钟前提交',
        href: '#R-204',
        action: <Status tone="waiting" label="待审批" />,
      },
      {
        id: 'T-88',
        title: '确认 auth-service 的 2 条失败用例',
        description: '昨天 18:20',
        href: '#T-88',
        action: <Status tone="waiting" label="待确认" />,
      },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    const rows = canvas.getAllByRole('link')
    await expect(rows).toHaveLength(2)
    await expect(rows[0]).toHaveAttribute('href', '#R-204')
    await expect(rows[0]).toHaveTextContent('待审批')
    await userEvent.tab()
    await expect(rows[0]).toHaveFocus()
    await userEvent.tab()
    await expect(rows[1]).toHaveFocus()
  },
}
