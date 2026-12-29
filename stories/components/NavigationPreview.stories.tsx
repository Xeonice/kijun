import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { NavigationPreview, SegmentedControl, Space, type NavigationItem } from '../../src/system'
import { guidance } from '../guidance'

const meta = {
  id: 'kijun-navigationpreview',
  title: 'Kijun 专用/NavigationPreview 导航预览',
  component: NavigationPreview,
  tags: ['autodocs'],
  parameters: guidance('NavigationPreview'),
  args: {
    label: '成员看到的导航',
    currentHref: '/releases',
    navigation: [
      { label: '概览', icon: 'House', href: '/' },
      { label: '费用报表', icon: 'FileText', href: 'https://example.com/billing', external: true },
      {
        label: '交付',
        icon: 'Box',
        children: [
          { label: '发布单', icon: 'Inbox', href: '/releases' },
          { label: '制品', icon: 'Layers', href: '/artifacts' },
          {
            label: '环境',
            children: [
              { label: '预发布', icon: 'TestTubeDiagonal', href: '/environments/staging' },
              { label: '生产', icon: 'Globe', href: '/environments/production' },
            ],
          },
        ],
      },
      {
        label: '质量',
        icon: 'ShieldCheck',
        children: [
          { label: '测试报告', icon: 'FileCheck2', href: '/reports' },
          { label: '缺陷', icon: 'ShieldAlert', href: '/defects' },
        ],
      },
    ],
  },
} satisfies Meta<typeof NavigationPreview>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: '收起和展开',
  play: async ({ canvas }) => {
    const picture = canvas.getByRole('img', { name: /^成员看到的导航/ })
    await expect(picture).toHaveAccessibleName(
      '成员看到的导航：概览、费用报表、交付（发布单、制品、环境（预发布、生产））、质量（测试报告、缺陷）',
    )
    // 它是一张图，里面的入口不能点击，也不能聚焦。
    await expect(picture.firstElementChild).toHaveAttribute('inert')
    // 分组都展开，当前页同时标在图标栏和侧栏里。
    await expect(picture.querySelectorAll('[aria-current]')).toHaveLength(2)
    // 分组里的分组和旁边的页面左边对齐，里面的页面从它的名称下方开始。
    const left = (name: string, part: string) => {
      const rows = [...picture.querySelectorAll('.ah-nav-entry')]
      const row = rows.find((entry) => entry.querySelector('span')?.textContent === name)
      return row!.querySelector(part)!.getBoundingClientRect().left
    }
    await expect(left('环境', 'span')).toBeCloseTo(left('制品', 'span'), 0)
    await expect(left('生产', 'svg')).toBeCloseTo(left('环境', 'span'), 0)
  },
}

function ByRole() {
  const [role, setRole] = useState('member')
  const navigation: NavigationItem[] = [
    { label: '概览', icon: 'House', href: '/' },
    {
      label: '交付',
      icon: 'Box',
      children: [
        { label: '发布单', icon: 'Inbox', href: '/releases' },
        { label: '发布策略', icon: 'GitPullRequestArrow', href: '/policies', hidden: role === 'member' },
      ],
    },
    {
      label: '平台管理',
      icon: 'Settings',
      short: '管理',
      children: [
        { label: '成员', icon: 'Users', href: '/members', hidden: role === 'member' },
        { label: '审计日志', icon: 'FileClock', href: '/audit', hidden: role === 'member' },
      ],
    },
  ]
  return (
    <Space vertical gap={16}>
      <SegmentedControl
        label="身份"
        value={role}
        onChange={setRole}
        options={[
          { value: 'member', label: '成员' },
          { value: 'admin', label: '管理员' },
        ]}
      />
      <NavigationPreview
        label={(role === 'admin' ? '管理员' : '成员') + '看到的导航'}
        navigation={navigation}
        currentHref="/"
      />
    </Space>
  )
}
export const Roles: Story = {
  name: '按身份核对',
  parameters: { controls: { disable: true } },
  render: () => <ByRole />,
  play: async ({ canvas, userEvent }) => {
    // 页面全部隐藏后，分组一起隐藏。
    await expect(canvas.getByRole('img')).toHaveAccessibleName('成员看到的导航：概览、交付（发布单）')
    await userEvent.click(canvas.getByRole('radio', { name: '管理员' }))
    await expect(canvas.getByRole('img')).toHaveAccessibleName(
      '管理员看到的导航：概览、交付（发布单、发布策略）、平台管理（成员、审计日志）',
    )
  },
}
