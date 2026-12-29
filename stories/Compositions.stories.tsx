import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor, within } from 'storybook/test'
import * as patterns from '../examples/Compositions'
const meta = {
  id: 'compose',
  title: '业务模式/高级组合',
  tags: ['!manifest'],
  parameters: { controls: { disable: true }, surface: 'recipe' },
} satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

export const ConsoleLayout: Story = {
  name: '后台布局',
  render: () => <patterns.ConsoleLayout />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('radio', { name: '项目' }))
    await expect(canvas.getByText('payments-api')).toBeVisible()
    await expect(canvas.getByText('预发布')).toBeVisible()
  },
}
export const PolicyForm: Story = {
  name: '策略表单',
  render: () => <patterns.PolicyForm />,
  play: async ({ canvas, userEvent }) => {
    const route = canvas.getByRole('textbox')
    await userEvent.clear(route)
    await userEvent.type(route, 'BadRoute')
    await expect(route).toBeInvalid()
    await userEvent.clear(route)
    await userEvent.type(route, 'payments-')
    await expect(route).toBeInvalid()
    await userEvent.clear(route)
    await userEvent.type(route, 'payments-canary')
    await expect(route).toBeValid()
    const field = canvas.getByRole('spinbutton')
    await userEvent.clear(field)
    await userEvent.type(field, '110')
    await expect(field).toBeInvalid()
    await userEvent.clear(field)
    await userEvent.type(field, '25')
    await userEvent.click(canvas.getByRole('button', { name: '保存分流草稿' }))
    await expect(canvas.getByText(/主路由 75%/)).toBeVisible()
    for (const weight of [71, 43, 42]) {
      await userEvent.clear(field)
      await userEvent.type(field, String(weight))
      await expect(canvas.queryByText('已保存草稿')).toBeNull()
      const remaining = 100 - weight + '%'
      await expect(canvas.getByText(remaining)).toBeVisible()
      await userEvent.click(canvas.getByRole('button', { name: '保存分流草稿' }))
      await expect(canvas.getByText(new RegExp('主路由 ' + remaining))).toBeVisible()
    }
  },
}
export const QueryTable: Story = {
  name: '查询表格',
  render: () => <patterns.QueryTableExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '下一页' }))
    await expect(canvas.getByRole('button', { name: '第 2 页' })).toHaveFocus()
    await userEvent.type(canvas.getByRole('searchbox'), 'missing')
    await userEvent.click(canvas.getByRole('button', { name: '清空查询' }))
    await expect(canvas.getByRole('searchbox')).toHaveFocus()
    await userEvent.type(canvas.getByRole('searchbox'), 'payments')
    await expect(canvas.getAllByRole('rowheader')).toHaveLength(2)
    await userEvent.click(canvas.getByRole('button', { name: /延迟/ }))
    await expect(canvas.getAllByRole('rowheader')[0]).toHaveTextContent('payments-api')
  },
}
export const ResourceDetails: Story = {
  name: '资源详情',
  render: () => <patterns.ResourceDetails />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'))
    await expect(canvas.getByText(/v11 ·/)).toBeVisible()
    await expect(canvas.getByText('85%')).toBeVisible()
  },
}
export const ArtifactList: Story = {
  name: '产物清单',
  render: () => <patterns.ArtifactList />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('radio', { name: '补丁' }))
    const btn = canvas.getByRole('button', { name: '查看缓存失效补丁' })
    await userEvent.click(btn)
    await expect(canvas.getByRole('dialog')).toHaveTextContent('涉及 2 个文件')
    await userEvent.keyboard('{Escape}')
    await expect(btn).toHaveFocus()
  },
}
export const EditableTable: Story = {
  name: '行内编辑',
  render: () => <patterns.EditableTable />,
  play: async ({ canvas, userEvent }) => {
    const entry = () => canvas.getByRole('button', { name: '编辑 payments-api' })
    await userEvent.click(entry())
    const input = canvas.getByRole('spinbutton')
    await userEvent.clear(input)
    await userEvent.type(input, '99')
    await expect(canvas.getByRole('button', { name: '保存' })).toBeDisabled()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(entry()).toHaveFocus())
    await expect(canvas.getByText('4')).toBeVisible()
    await userEvent.click(entry())
    await userEvent.clear(canvas.getByRole('spinbutton'))
    await userEvent.type(canvas.getByRole('spinbutton'), '6')
    await userEvent.click(canvas.getByRole('button', { name: '保存' }))
    await expect(canvas.getByRole('status')).toHaveTextContent('已保存为 6')
  },
}
export const PortalHome: Story = {
  name: '门户首页',
  parameters: { surface: 'product' },
  render: () => <patterns.PortalHome />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const main = within(canvas.getByRole('main'))
    const title = () => main.getByRole('heading', { level: 1 })
    // 窄屏时导航在抽屉里，这里只检查常驻的侧栏。
    const nav = canvas.queryByRole('navigation', { name: '主导航' })
    const beside = (name: string) => nav && within(nav).queryByRole('link', { name: name + '，主导航' })
    await step('每个系统一张卡片，没有权限的入口不出现', async () => {
      await expect(main.getAllByRole('heading', { level: 2 }).map((item) => item.textContent)).toEqual([
        '交付',
        '质量',
        '运行',
        '知识库',
      ])
      await expect(main.getByRole('link', { name: '制品' })).toHaveAttribute('href', '#/artifacts')
      await expect(canvas.queryByText('发布策略')).toBeNull()
      await expect(main.getByRole('link', { name: '打开知识库' })).toHaveAttribute('target', '_blank')
      // 没有待办的系统不留空栏。
      await expect(main.getAllByText('待我处理')).toHaveLength(3)
    })
    await step('从待办进入所在的列表，那一项已经选中', async () => {
      await userEvent.click(main.getByRole('link', { name: /^批准 payments-api 发布到生产/ }))
      await waitFor(() => expect(title()).toHaveFocus())
      await expect(title()).toHaveTextContent('发布单')
      if (nav) await expect(beside('发布单 2')).toHaveAttribute('aria-current', 'true')
      const summary = () => main.getByRole('heading', { level: 2 })
      await expect(summary()).toHaveTextContent('批准 payments-api 发布到生产')
      await userEvent.click(main.getByRole('button', { name: /批准 web-console 发布到预发布/ }))
      await expect(summary()).toHaveTextContent('批准 web-console 发布到预发布')
    })
    await step('用快捷键搜索所有系统的页面', async () => {
      await userEvent.keyboard('{Meta>}k{/Meta}')
      const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog', { name: '搜索页面' })
      const box = within(dialog).getByRole('combobox')
      await waitFor(() => expect(box).toHaveFocus())
      await userEvent.keyboard('运行')
      await expect(within(dialog).getAllByRole('option')).toHaveLength(3)
      await userEvent.keyboard('{ArrowDown}{Enter}')
      await waitFor(() => expect(title()).toHaveFocus())
      await expect(title()).toHaveTextContent('告警')
    })
    await step('从导航回到概览', async () => {
      const menu = canvas.queryByRole('button', { name: '打开导航' })
      if (menu) await userEvent.click(menu)
      const opened = within(canvas.getByRole('navigation', { name: '主导航' }))
      await userEvent.click(opened.getByRole('link', { name: '概览，主导航' }))
      await waitFor(() => expect(title()).toHaveFocus())
      await expect(title()).toHaveTextContent('概览')
    })
  },
}
export const PortalHomeFailed: Story = {
  name: '待办没有取到',
  parameters: { surface: 'product' },
  render: () => <patterns.PortalHome offline="质量" />,
  play: async ({ canvas, userEvent }) => {
    const main = within(canvas.getByRole('main'))
    // 只影响这个系统的卡片，入口仍可打开。
    await expect(main.getByText('没有取到待办，入口仍可打开。')).toBeVisible()
    await expect(main.getByRole('link', { name: '测试报告' })).toBeVisible()
    await expect(main.getByRole('link', { name: '全部 2 项，交付' })).toBeVisible()
    await userEvent.click(main.getByRole('button', { name: '重试，质量' }))
    await waitFor(() => expect(main.getByRole('link', { name: '全部 1 项，质量' })).toHaveFocus())
    await expect(main.queryByText('没有取到待办，入口仍可打开。')).toBeNull()
  },
}
export const NavigationSettings: Story = {
  name: '导航配置',
  parameters: { surface: 'product' },
  render: () => <patterns.NavigationSettings />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const main = within(canvas.getByRole('main'))
    const press = (name: string) => userEvent.click(main.getByRole('button', { name }))
    const entry = (name: string) => main.queryByRole('treeitem', { name: new RegExp('^' + name) })
    const heading = () => main.getByRole('heading', { level: 1 })
    const preview = () => main.getByRole('img', { name: /^普通成员看到的导航/ })
    await step('预览只含普通成员能看到的入口', async () => {
      await expect(entry('发布策略 仅管理员')).toBeVisible()
      await expect(preview()).toHaveAccessibleName(
        '普通成员看到的导航：概览、费用报表、交付（发布单、制品、环境（预发布、生产））、质量（测试报告、缺陷）',
      )
      await expect(main.queryByRole('button', { name: '保存导航' })).toBeNull()
    })
    await step('新增一个分组，再删除它', async () => {
      await press('新增入口')
      await waitFor(() => expect(heading()).toHaveFocus())
      await expect(heading()).toHaveTextContent('新增入口')
      await expect(main.getByText('填好「未命名」后，在这里核对修改。')).toBeVisible()
      await userEvent.click(main.getByRole('radio', { name: '分组' }))
      await userEvent.type(main.getByRole('textbox', { name: /^名称/ }), '成本')
      await expect(main.getByRole('row', { name: /^成本/ })).toHaveTextContent('没有不分组')
      await press('删除分组')
      await press('删除')
      await waitFor(() => expect(heading()).toHaveFocus())
      await expect(heading()).toHaveTextContent('导航配置')
      await expect(entry('成本')).toBeNull()
    })
    await step('放弃修改前列出会丢掉什么', async () => {
      await userEvent.click(within(main.getByRole('tree')).getByText('缺陷'))
      await waitFor(() => expect(heading()).toHaveTextContent('编辑页面'))
      await userEvent.click(main.getByRole('radio', { name: '仅管理员' }))
      await userEvent.click(main.getByRole('link', { name: '导航配置' }))
      await expect(await main.findByText('1 项未保存')).toBeVisible()
      await expect(preview()).not.toHaveAccessibleName(/缺陷/)
      await press('放弃修改')
      const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog', { name: '放弃 1 项修改？' })
      const lost = within(dialog).getByRole('row', { name: /^缺陷的可见范围/ })
      await waitFor(() => expect(lost).toBeVisible())
      await userEvent.click(within(dialog).getByRole('button', { name: '确认放弃' }))
      await waitFor(() => expect(heading()).toHaveFocus())
      await expect(preview()).toHaveAccessibleName(/测试报告、缺陷/)
      await expect(main.queryByRole('button', { name: '放弃修改' })).toBeNull()
    })
  },
}
export const NavigationEntry: Story = {
  name: '编辑导航入口',
  parameters: { surface: 'product' },
  render: () => <patterns.NavigationSettings start="#/navigation/releases" />,
  play: async ({ canvas, userEvent, step }) => {
    const main = within(canvas.getByRole('main'))
    const field = (name: string) => main.getByRole('textbox', { name: new RegExp('^' + name) })
    const button = (name: string) => main.getByRole('button', { name })
    const choose = (name: string, option: string) =>
      userEvent.selectOptions(main.getByRole('combobox', { name }), option)
    const change = (name: string) => main.getByRole('row', { name: new RegExp('^' + name) })
    // 窄屏只显示正文，入口列表在上一级页面。
    const beside = main.queryByRole('tree')
    const entry = (name: string) => main.getByRole('treeitem', { name: new RegExp('^' + name) })
    await step('写错时说明原因，保存会回到出错的字段', async () => {
      await expect(button('保存导航')).toBeDisabled()
      await userEvent.clear(field('地址'))
      await userEvent.type(field('地址'), '/artifacts')
      await expect(main.getByText('「制品」已经使用这个地址。')).toBeVisible()
      if (beside) {
        await expect(entry('发布单 需修改')).toHaveAttribute('aria-selected', 'true')
        await expect(entry('制品$')).toBeVisible()
      }
      await userEvent.click(button('保存导航'))
      await waitFor(() => expect(field('地址')).toHaveFocus())
      await userEvent.clear(field('地址'))
      await userEvent.type(field('地址'), '/release-notes')
      await expect(main.getByText('1 项未保存')).toBeVisible()
    })
    await step('逐项列出改动，预览跟着变化', async () => {
      await userEvent.clear(field('名称'))
      await userEvent.type(field('名称'), '发布')
      await choose('顺序', '在「制品」后面')
      await expect(change('发布单的地址')).toHaveTextContent('/releases/release-notes')
      await expect(change('发布单的名称')).toHaveTextContent('发布单发布')
      await expect(change('交付的顺序')).toHaveTextContent('制品、发布、发布策略')
      await userEvent.click(main.getByRole('radio', { name: '仅管理员' }))
      await expect(change('发布单的可见范围')).toHaveTextContent('所有成员仅管理员')
      await expect(main.getByRole('img', { name: /^普通成员看到的导航/ })).toHaveAccessibleName(
        /交付（制品、环境（预发布、生产））/,
      )
      await choose('所属分组', '质量')
      await expect(change('发布单的所属分组')).toHaveTextContent('交付质量')
      await expect(main.getByRole('combobox', { name: '顺序' })).toHaveDisplayValue('在「缺陷」后面')
    })
    await step('一次保存整份导航', async () => {
      await userEvent.click(button('保存导航'))
      await waitFor(() => expect(main.getByRole('heading', { level: 1 })).toHaveFocus())
      await expect(canvas.getByText('导航已保存。')).toBeVisible()
      await expect(main.getByText('尚未修改')).toBeVisible()
      await expect(button('保存导航')).toBeDisabled()
      await userEvent.click(button('取消'))
      await waitFor(() => expect(main.getByRole('heading', { level: 1 })).toHaveTextContent('导航配置'))
      await expect(entry('发布 仅管理员')).toBeVisible()
    })
  },
}
