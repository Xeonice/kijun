import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card, Descriptions } from '../../src/system'
import { guidance } from '../guidance'

/** 以键值对展示单个对象的属性。 */
const meta = {
  id: 'kijun-descriptions',
  title: '数据展示/Descriptions 描述列表',
  component: Descriptions,
  tags: ['autodocs'],
  parameters: guidance('Descriptions'),
  args: {
    label: '运行属性',
    columns: 2,
    items: [
      { label: '项目', value: 'payments-api' },
      { label: '环境', value: '生产' },
      { label: '负责人', value: '周知遥' },
      { label: '策略', value: '写入前审批' },
    ],
  },
} satisfies Meta<typeof Descriptions>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = { name: '基本用法' }
export const Alternative: Story = { name: '单列详情', args: { columns: 1 } }
export const Rows: Story = { name: '逐行核对', args: { variant: 'rows' } }
export const Strip: Story = {
  name: '详情页顶部的横条',
  args: {
    variant: 'strip',
    items: [
      { label: '项目', value: 'payments-api' },
      { label: '目标环境', value: '生产' },
      { label: '影响范围', value: '12 个实例' },
    ],
  },
  // 横条是浅灰色的，放在详情页的白色面板里才看得出来。
  render: (args) => (
    <Card title="合并重复的支付回调">
      <Descriptions {...args} />
    </Card>
  ),
}
