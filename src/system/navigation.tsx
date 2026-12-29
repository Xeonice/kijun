'use client'
import {
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { ArrowUpRight, Check, ChevronDown, ChevronRight, ChevronLeft, FileText, Folder } from 'lucide-react'
import { Button, IconButton } from './core.js'
import { Badge } from './content.js'
import {
  OpenGroups,
  isGroup,
  isModified,
  revealInList,
  usePopup,
  useValue,
  clamp,
  type ChoiceOption,
  type LinkItem,
  type OpenGroupsState,
} from './shared.js'

export type AnchorProps = {
  /** 给出当前页目录的名称。 */
  label: string
  /** 用 href 定位目标，current 标记当前位置。 */
  items: readonly LinkItem[]
  /** 嵌入其他路由时调用自定义跳转，保留原生键盘激活行为。 */
  onJump?: (href: string) => void
  /** 再次激活当前地址时重新定位到原章节。 */
  onRepeat?: (href: string) => void
  /** 控制目录在文档中的位置。 */
  className?: string
  /** 监听目录滚动所在的容器。 */
  ref?: Ref<HTMLElement>
}
/** 在长文档中按章节跳转，同时显示阅读位置。 链接对应稳定的标题 ID，当前小节只标记一项。 */
export function Anchor({ label, items, onJump, onRepeat, className = '', ref }: AnchorProps) {
  return (
    <nav aria-label={label} className={'ah-kit ah-anchor ' + className} ref={ref}>
      <b>{label}</b>
      {items.map(({ href, label, current }) =>
        onJump ? (
          <Button
            key={href}
            variant="quiet"
            size="sm"
            aria-current={current ? 'location' : undefined}
            onClick={() => onJump(href)}
          >
            {label}
          </Button>
        ) : (
          <a
            key={href}
            href={href}
            aria-current={current ? 'location' : undefined}
            onClick={(e) => {
              if (e.currentTarget.hash === location.hash && !e.metaKey && !e.ctrlKey) onRepeat?.(href)
            }}
          >
            {label}
          </a>
        ),
      )}
    </nav>
  )
}

export type BreadcrumbProps = {
  /** 从上级到当前页的短名称和地址，末项自动变为纯文本。 */
  items: readonly { label: string; href?: string }[]
  /** 导航区域的无障碍名称。 */
  label?: string
}
/** 展现当前位置及可回到的上级范围。 末项保留对象完整名称，父级链接恢复原有范围。 */
export function Breadcrumb({ items, label = '面包屑' }: BreadcrumbProps) {
  return (
    <nav className="ah-kit ah-crumb" aria-label={label}>
      <ol>
        {items.map((part, i) => (
          <li key={i}>
            {i > 0 && <ChevronRight size={13} aria-hidden="true" />}
            {i === items.length - 1 || !part.href ? (
              <span aria-current={i === items.length - 1 ? 'page' : undefined}>{part.label}</span>
            ) : (
              <a href={part.href}>{part.label}</a>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export type DropdownProps = {
  /** 下拉操作入口的名称。 */
  label: string
  /** 稳定标识、操作名称和可选的禁用状态。 */
  items: readonly (ChoiceOption & { icon?: ReactNode; hint?: string; action?: boolean })[]
  /** 已选中项目的值。提供后，非操作选项为单选菜单项。 */
  value?: string
  /** 自定义触发器内容，未传入时显示当前项或菜单名。 */
  children?: ReactNode
  /** 菜单内的非交互说明。 */
  header?: ReactNode
  /** 触发按钮的布局类名。 */
  className?: string
  /** 触发按钮的操作层级。 */
  variant?: 'secondary' | 'quiet'
  /** 浮层与触发按钮对齐的一侧。 */
  align?: 'start' | 'end'
  /** 首选菜单宽度，仍受视口宽度约束。 */
  width?: number
  /** 将菜单放在当前视口坐标系，避免被可滚动的列表或面板裁切。 */
  fixed?: boolean
  /** 触发器可见文字已经完整说明操作时，用它作为无障碍名称。 */
  nameFromContent?: boolean
  /** 选择操作后返回其标识。 */
  onSelect?: (value: string) => void
  /** 禁止展开菜单。 */
  disabled?: boolean
}
// Keep the focused choice visible without scrolling an embedding document.
// A fixed menu may still be waiting for its asynchronous viewport placement.
function focusChoice(item: HTMLElement) {
  item.focus({ preventScroll: true })
  const menu = item.closest<HTMLElement>('.ah-dropdown')
  if (!menu) return
  const row = item.getBoundingClientRect()
  const frame = menu.getBoundingClientRect()
  if (row.top < frame.top) menu.scrollTop += row.top - frame.top - menu.clientTop
  else if (row.bottom > frame.bottom) menu.scrollTop += row.bottom - frame.bottom + menu.clientTop
}
const choicesOf = (root: HTMLElement | null) =>
  Array.from(root?.querySelectorAll<HTMLElement>('.ah-dropdown :is(button:enabled, a[href])') ?? [])
// Every popup list moves with the same keys, whether it holds actions or links.
function moveChoice(event: KeyboardEvent, root: HTMLElement | null) {
  const all = choicesOf(root)
  const index = all.indexOf(event.target as HTMLElement)
  const next =
    event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? all.length - 1
        : event.key === 'ArrowUp'
          ? (index + all.length - 1) % all.length
          : event.key === 'ArrowDown'
            ? (index + 1) % all.length
            : -1
  if (next < 0) return
  event.preventDefault()
  focusChoice(all[next])
}

/** 收纳一组低频且上下文明确的操作。 触发器说明对象，危险动作选中后另行确认。 */
export function Dropdown({
  label,
  items,
  onSelect,
  disabled,
  value,
  children,
  header,
  className,
  variant,
  align,
  width,
  fixed,
  nameFromContent,
}: DropdownProps) {
  const { root, trigger, open, dismiss, setOpen } = usePopup(align, fixed),
    id = useId(),
    last = useRef(false)
  const choice = items.find((item) => item.value === value)?.label
  const name = children == null && choice && !label.includes(choice) ? choice + '，' + label : label
  useLayoutEffect(() => {
    if (open) {
      const choices = choicesOf(root.current)
      const selected = choices.find((button) => button.getAttribute('aria-checked') === 'true')
      const chosen = last.current ? choices.at(-1) : (selected ?? choices[0])
      if (chosen) focusChoice(chosen)
    }
  }, [open, root])
  return (
    <div className="ah-kit ah-popup" ref={root}>
      <Button
        ref={trigger}
        className={className}
        variant={variant}
        title={label}
        aria-label={nameFromContent ? undefined : name}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        disabled={disabled || items.every((o) => o.disabled)}
        onClick={() => {
          last.current = false
          setOpen(!open)
        }}
        onKeyDown={(e) => {
          if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.preventDefault()
            last.current = e.key === 'ArrowUp'
            setOpen(true)
          }
        }}
      >
        {children ?? (
          <>
            {choice ?? label}
            <ChevronDown size={15} aria-hidden="true" />
          </>
        )}
      </Button>
      {open && (
        <div
          id={id}
          className="ah-layer ah-dropdown"
          data-fixed={fixed || undefined}
          style={{ width, position: fixed ? 'fixed' : undefined }}
          aria-label={label}
          role="menu"
          onKeyDown={(e) => moveChoice(e, root.current)}
        >
          {header}
          {items.map((item) => (
            <button
              key={item.value}
              type="button"
              role={value != null && !item.action ? 'menuitemradio' : 'menuitem'}
              aria-checked={value != null && !item.action ? item.value === value : undefined}
              tabIndex={-1}
              disabled={item.disabled}
              onClick={() => {
                dismiss()
                onSelect?.(item.value)
              }}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.hint && <small>{item.hint}</small>}
              {item.value === value && !item.action && <Check size={15} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** 导航中的一个页面。 */
export type MenuLink = LinkItem & {
  /** 名称前的图标。 */
  icon?: ReactNode
  /** 待处理的数量，为 0 时不显示。分组收起时，在分组那一行显示藏起来的合计。 */
  count?: number
  /** 名称后的其他标记。 */
  suffix?: ReactNode
  /** 只显示图标或需要补充说明时的完整名称。 */
  accessibleLabel?: string
  /** 代替图标和名称的内容，不嵌套其他可点击控件。 */
  content?: ReactNode
  /** 属于其他系统。在新标签页打开，不触发 onNavigate。 */
  external?: boolean
}
// Code written for a flat list reads and sets these on every entry. A group ignores them.
type FlatFields = Partial<Pick<MenuLink, 'current' | 'title' | 'suffix' | 'accessibleLabel' | 'content'>>
/** 一组页面。第一级写成小标题，分组里的分组是一行，箭头在图标的位置。点击只展开或收起，不跳转。 */
export type MenuGroup = FlatFields & {
  /** 分组名称，同一层内不重复。 */
  label: string
  /** 分组里的页面和下一层分组，最多再分一层。没有页面时整组不显示。 */
  children: readonly (MenuLink | MenuGroup)[]
  /** 首次显示时是否展开。第一级默认收起，分组里的分组默认展开。当前页所在的分组不用写，默认就是展开的。 */
  defaultOpen?: boolean
  /** 只显示图标时，代表第一级的分组。平时不显示。 */
  icon?: ReactNode
  /** 只显示图标时，写在第一级分组的图标下面，最多 3 个字。省略时用 label。 */
  short?: string
  /** 分组不是页面。需要概览页时放在第一个。 */
  href?: undefined
}

type MenuEntry = MenuLink | MenuGroup
type MenuPlace = { link: MenuLink; groups: readonly string[] }
const waiting = (count = 0) => (count ? '，' + count + ' 项待处理' : '')

// Two groups may hold a group of the same name, so a nested one is known by its whole path.
// No name contains the character between the parts.
const STEP = '\0'
const keyOf = (item: MenuGroup, parent?: string) =>
  parent === undefined ? item.label : parent + STEP + item.label
// An entry from a server that is neither a page nor a group is left out.
const leadsNowhere = (item: MenuLink) => (item.href as string | null | undefined) == null
// Every page with the groups around it, the outermost first.
const pagesOf = (items: readonly MenuEntry[], groups: readonly string[] = []): readonly MenuPlace[] =>
  items.flatMap((item) => {
    if (isGroup(item)) return pagesOf(item.children, [...groups, keyOf(item, groups.at(-1))])
    return leadsNowhere(item) ? [] : [{ link: item, groups }]
  })

// The same address wins. Otherwise take the longest parent address, so that a
// detail page still marks the list it belongs to. A root such as / or #/ is
// the parent of every address and only ever matches itself.
function locate(places: readonly MenuPlace[], address: string) {
  const plain = (href: string) => href.replace(/([^#/])\/+$/, '$1')
  const target = plain(address)
  return places
    .flatMap((place) => {
      if (place.link.external) return []
      const href = plain(place.link.href)
      const rest = target.startsWith(href) ? target.slice(href.length) : undefined
      if (rest === undefined || !/^($|[/?#&])/.test(rest)) return []
      return [{ ...place, page: !rest.startsWith('/'), size: href.length }]
    })
    .sort((a, b) => b.size - a.size)[0]
}

// The pages of a group in a popup, for a rail of icons and for a horizontal bar.
function MenuFlyout({
  group,
  name,
  current,
  beside,
  className,
  onKeyDown,
  children,
}: {
  group: MenuGroup
  name: string
  current: boolean
  beside: boolean
  className?: string
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void
  children: (leave: () => void) => ReactNode
}) {
  const { root, trigger, open, setOpen, dismiss } = usePopup('start', true, beside)
  const id = useId()
  const last = useRef(false)
  useLayoutEffect(() => {
    if (!open) return
    const choices = choicesOf(root.current)
    const chosen = last.current
      ? choices.at(-1)
      : (choices.find((link) => link.hasAttribute('aria-current')) ?? choices[0])
    if (chosen) focusChoice(chosen)
  }, [open, root])
  // The keys of the list around the trigger keep their meaning.
  const keys = !beside || !onKeyDown ? ['ArrowDown', 'ArrowUp'] : ['ArrowRight']
  return (
    <div className="ah-popup ah-menu-group" ref={root}>
      <button
        ref={trigger}
        type="button"
        className={['ah-menu-trigger', className].filter(Boolean).join(' ')}
        title={beside && !open ? name : undefined}
        aria-label={name}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-current={current ? 'true' : undefined}
        onKeyDown={(event) => {
          if (isModified(event) || !keys.includes(event.key)) return onKeyDown?.(event)
          event.preventDefault()
          last.current = event.key === 'ArrowUp'
          setOpen(true)
        }}
        onClick={() => {
          last.current = false
          setOpen(!open)
        }}
      >
        {beside && (group.icon ?? <Folder size={19} strokeWidth={1.7} aria-hidden="true" />)}
        <span>{beside ? (group.short ?? group.label) : group.label}</span>
        {!beside && <ChevronDown size={15} aria-hidden="true" />}
      </button>
      {open && (
        <div
          id={id}
          // A press on the heading keeps the focus here, so Escape still closes the list.
          tabIndex={-1}
          className="ah-layer ah-dropdown ah-menu-flyout"
          data-fixed
          style={{ position: 'fixed' }}
          role="group"
          aria-label={group.label}
          onKeyDown={(event) => {
            // With a modifier the keys belong to the browser, such as going back.
            if (isModified(event)) return
            if (beside && event.key === 'ArrowLeft') {
              event.preventDefault()
              dismiss()
            } else moveChoice(event, root.current)
          }}
        >
          {beside && (
            <div className="ah-menu-heading" aria-hidden="true">
              {group.label}
            </div>
          )}
          {children(dismiss)}
        </div>
      )}
    </div>
  )
}

export type MenuProps = {
  /** 区分不同层级的导航区域。 */
  label: string
  /** 在长列表中让方向键移动焦点，Enter 才打开链接。 */
  arrowNavigation?: boolean
  /** 仅滚动当前菜单以显示选中项，保留页面本身的阅读位置。 */
  revealCurrent?: boolean
  /** 页面写 href，分组写 children。点击分组只展开或收起。复杂条目使用 content 绘制说明，不嵌套其他可点击控件。 */
  items: readonly (MenuLink | MenuGroup)[]
  /** 当前页面的地址。传入后忽略各项的 current，详情页会标出地址最接近的上级页面。 */
  currentHref?: string
  /** 只显示图标，页面名称改作提示。分组在图标下写短名，点击后在旁边列出页面。 */
  collapsed?: boolean
  /** 导航入口的布局类名，例如折叠侧栏。第一级的小标题和弹出的列表不使用。 */
  itemClassName?: string
  /** 顶栏使用水平排列，侧栏使用垂直排列。水平排列时分组在下方弹出。 */
  direction?: 'row' | 'column'
  /** 点击后关闭移动目录。自定义路由可通过事件接管普通跳转，保留带修饰键的原生链接行为。 */
  onNavigate?: (href: string, event: React.MouseEvent<HTMLAnchorElement>) => void
  /** 控制导航区域的位置。 */
  className?: string
  /** 父级已有 nav 地标时使用普通容器。 */
  embedded?: boolean
}
/** 为顶栏、侧栏和资源目录提供同一种链接导航。 跨地址导航保留链接语义，组内只有一个当前项。 */
export function Menu({
  label,
  items,
  currentHref,
  collapsed = false,
  direction = 'column',
  itemClassName,
  onNavigate,
  className = '',
  embedded = false,
  arrowNavigation = false,
  revealCurrent = false,
}: MenuProps) {
  const id = useId()
  const root = useRef<HTMLElement>(null)
  const current = useRef<HTMLAnchorElement>(null)
  const places = pagesOf(items)
  const found = currentHref === undefined ? undefined : locate(places, currentHref)
  const marked = (link: MenuLink) => (currentHref === undefined ? !!link.current : link === found?.link)
  const active = places.findIndex(({ link }) => marked(link))
  const here = places[active] as MenuPlace | undefined
  const activeHref = here?.link.href
  const holder = here?.groups.at(-1)
  const nested = places.some(({ groups }) => groups.length > 1)
  const own = useState<OpenGroupsState>({})
  const [toggled, toggle] = useContext(OpenGroups) ?? own
  // A group stays open after its page was left, so the next link does not move away.
  useLayoutEffect(() => {
    if (holder === undefined) return
    const path = holder.split(STEP).map((_, depth, names) => names.slice(0, depth + 1).join(STEP))
    toggle((all) =>
      path.every((key) => key in all)
        ? all
        : { ...Object.fromEntries(path.map((key) => [key, true])), ...all },
    )
  }, [holder, toggle])
  const opened = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (opened.current) revealInList(opened.current)
    opened.current = null
  }, [toggled])
  useLayoutEffect(() => {
    const link = current.current
    const list = root.current
    if (!revealCurrent || !link || !list) return
    const frame = list.getBoundingClientRect()
    const item = link.getBoundingClientRect()
    if (item.top < frame.top) list.scrollTop += item.top - frame.top
    else if (item.bottom > frame.bottom) list.scrollTop += item.bottom - frame.bottom
  }, [revealCurrent, active, activeHref, places.length])

  const onKeyDown = arrowNavigation
    ? (event: KeyboardEvent<HTMLElement>) => {
        if (isModified(event) || event.nativeEvent.isComposing) return
        const prev = direction === 'column' ? 'ArrowUp' : 'ArrowLeft'
        const next = direction === 'column' ? 'ArrowDown' : 'ArrowRight'
        if (![prev, next, 'Home', 'End'].includes(event.key)) return
        event.preventDefault()
        const all = Array.from(
          root.current?.querySelectorAll<HTMLElement>(
            'a[href], button:is(.ah-menu-caption, .ah-menu-toggle, .ah-menu-trigger)',
          ) ?? [],
        )
        const index = all.indexOf(event.currentTarget)
        const target =
          event.key === prev
            ? all[index - 1]
            : event.key === next
              ? all[index + 1]
              : all.at(event.key === 'Home' ? 0 : -1)
        target?.focus()
      }
    : undefined

  // Inside a flyout, leave closes it and returns focus before the application navigates.
  function linkTo(item: MenuLink, leave?: () => void, beside = false) {
    const reading = marked(item)
    // An icon alone says neither where it leads nor that it opens a new tab.
    const bare = collapsed && !leave
    const full = item.label + waiting(item.count) + (item.external ? '，在新标签页打开' : '')
    return (
      <a
        href={item.href}
        key={item.href}
        title={item.title ?? (bare ? full : undefined)}
        className={leave ? undefined : itemClassName}
        target={item.external ? '_blank' : undefined}
        rel={item.external ? 'noopener' : undefined}
        ref={reading ? current : undefined}
        onKeyDown={leave ? undefined : onKeyDown}
        aria-label={item.accessibleLabel ?? (bare || (item.count && !item.content) ? full : undefined)}
        aria-current={
          !reading ? undefined : found && !found.page ? 'true' : direction === 'row' ? 'location' : 'page'
        }
        onClick={(event) => {
          if (event.button === 0 && !isModified(event)) leave?.()
          if (!item.external) onNavigate?.(item.href, event)
        }}
      >
        {item.content ?? (
          <>
            {item.icon ??
              (bare ? (
                <FileText size={19} strokeWidth={1.7} aria-hidden="true" />
              ) : (
                beside && <i className="ah-menu-space" aria-hidden="true" />
              ))}
            <span>{item.label}</span>
            {item.external && (
              <ArrowUpRight
                className="ah-menu-external"
                size={14}
                strokeWidth={1.7}
                role="img"
                aria-label="在新标签页打开"
              />
            )}
            {!!item.count && <Badge label={item.label} count={item.count} subtle />}
            {item.suffix}
            {leave && reading && <Check size={15} aria-hidden="true" />}
          </>
        )}
      </a>
    )
  }

  // The content of one level. Where a group holds a further group, a page without an icon keeps the
  // place of the arrow. The names of a level then start on one line in the whole list. A popup shows
  // a single group, so only that group counts.
  const level = (
    entries: readonly MenuEntry[],
    at: string,
    parent?: string,
    leave?: () => void,
  ): ReactNode => {
    const holdsGroup = leave
      ? parent?.includes(STEP) || pagesOf(entries).some(({ groups }) => groups.length > 0)
      : nested
    return entries.map((item, index) => {
      if (isGroup(item)) return groupOf(item, at + '-' + index, parent, leave)
      return leadsNowhere(item) ? null : linkTo(item, leave, parent !== undefined && holdsGroup)
    })
  }

  function groupOf(item: MenuGroup, spot: string, parent?: string, leave?: () => void): ReactNode {
    const inside = pagesOf(item.children)
    if (!inside.length) return null
    const key = keyOf(item, parent)
    const depth = key.split(STEP).length - 1
    const holds = !!here?.groups.includes(key)
    const total = inside.reduce((sum, { link }) => sum + (link.count ?? 0), 0)
    const named = (count: number) => item.label + waiting(count)
    if (!depth && (collapsed || direction === 'row'))
      return (
        <MenuFlyout
          key={'group:' + item.label}
          group={item}
          name={named(total)}
          current={holds}
          beside={direction === 'column'}
          className={itemClassName}
          onKeyDown={onKeyDown}
        >
          {(close) => level(item.children, spot, key, close)}
        </MenuFlyout>
      )
    // The first level starts closed. What it holds is then seen with one click.
    const open = toggled[key] ?? (holds || (item.defaultOpen ?? depth > 0))
    // Closing a group never hides where the reader is, so its current page stays.
    const kept = !open && holds ? here?.link : undefined
    const rest = open ? 0 : total - (kept?.count ?? 0)
    const arrow = <ChevronRight size={14} strokeWidth={1.7} aria-hidden="true" />
    return (
      <div
        key={'group:' + item.label}
        className={depth ? 'ah-menu-branch' : 'ah-menu-group'}
        data-rows={open || !!kept}
      >
        <button
          type="button"
          className={
            depth
              ? ['ah-menu-toggle', leave ? undefined : itemClassName].filter(Boolean).join(' ')
              : 'ah-menu-caption'
          }
          aria-label={named(rest)}
          aria-expanded={open}
          aria-controls={open || kept ? spot : undefined}
          onKeyDown={leave ? undefined : onKeyDown}
          onClick={(event) => {
            // Safari does not focus a pressed button. The keys of the popup start from this row.
            if (leave) event.currentTarget.focus({ preventScroll: true })
            opened.current = open ? null : event.currentTarget.parentElement
            toggle((all) => ({ ...all, [key]: !open }))
          }}
        >
          {depth > 0 && arrow}
          <span>{item.label}</span>
          {!depth && arrow}
          {rest > 0 && <Badge label={item.label} count={rest} subtle />}
        </button>
        {(open || kept) && (
          <div
            id={spot}
            className="ah-menu-children"
            style={{ '--kijun-menu-depth': depth } as CSSProperties}
            role="group"
            aria-label={item.label}
          >
            {kept ? linkTo(kept, leave, nested) : level(item.children, spot, key, leave)}
          </div>
        )}
      </div>
    )
  }
  const Root = embedded ? 'div' : 'nav'
  return (
    <Root
      ref={root as Ref<HTMLDivElement>}
      className={'ah-kit ah-menu ' + className}
      data-direction={direction}
      data-collapsed={collapsed || undefined}
      aria-label={embedded ? undefined : label}
    >
      {level(items, id)}
    </Root>
  )
}

export type PaginationProps = {
  /** 当前筛选范围的记录数。 */
  total: number
  /** 单页条数，最少一条。 */
  pageSize?: number
  /** 受控页码，从 1 开始。 */
  page?: number
  /** 默认页码，越界时按最后一页显示。 */
  defaultPage?: number
  /** 请求展示另一页。 */
  onChange?: (page: number) => void
  /** 导航区域名称。 */
  label?: string
}
/** 按相同大小分批浏览记录，明确当前位置。 筛选变化时重置到第一页，列表与分页使用同一份查询结果。 */
export function Pagination({
  total,
  pageSize = 10,
  page,
  defaultPage = 1,
  onChange,
  label = '分页',
}: PaginationProps) {
  const [raw, set] = useValue(page, defaultPage, onChange),
    end = Math.max(1, Math.ceil(total / Math.max(1, Math.floor(pageSize)))),
    active = clamp(Math.floor(raw), 1, end)
  const start = clamp(active - 1, 1, Math.max(1, end - 2))
  const current = useRef<HTMLButtonElement>(null)
  const boundary = useRef<number | null>(null)
  function step(next: number) {
    // A native button loses focus when it becomes disabled at either end.
    boundary.current = next === 1 || next === end ? next : null
    set(next)
  }
  useLayoutEffect(() => {
    if (boundary.current === active) current.current?.focus()
    boundary.current = null
  }, [active])
  return (
    <nav className="ah-kit ah-pages" aria-label={label}>
      <IconButton size="sm" label="上一页" disabled={active <= 1} onClick={() => step(active - 1)}>
        <ChevronLeft size={16} />
      </IconButton>
      {Array.from({ length: Math.min(end, 3) }, (_, i) => start + i).map((n) => (
        <Button
          key={n}
          ref={active === n ? current : undefined}
          size="sm"
          aria-label={'第 ' + n + ' 页'}
          variant={active === n ? 'primary' : 'quiet'}
          aria-current={active === n ? 'page' : undefined}
          onClick={() => {
            if (n !== active) set(n)
          }}
        >
          {n}
        </Button>
      ))}
      <IconButton size="sm" label="下一页" disabled={active >= end} onClick={() => step(active + 1)}>
        <ChevronRight size={16} />
      </IconButton>
      <span aria-live="polite">
        第 {active} / {end} 页
      </span>
    </nav>
  )
}

export type StepsProps = {
  /** 有明确先后顺序的阶段名称。 */
  items: readonly string[]
  /** 当前序号，从 0 开始。 */
  current: number
  /** 当前步骤有需要用户修复的问题。 */
  error?: boolean
  /** 步骤组名称。 */
  label?: string
  /** 允许返回已经完成的步骤。 */
  onChange?: (index: number) => void
}
/** 说明多步配置的完成进度和剩余操作。 每步有可验证的结束条件，返回时保留已填内容。 */
export function Steps({ items, current, error = false, label = '操作步骤', onChange }: StepsProps) {
  const active = clamp(current, 0, items.length - 1)
  return (
    <ol aria-label={label} className="ah-kit ah-steps">
      {items.map((name, i) => (
        <li
          key={i}
          aria-current={active === i ? 'step' : undefined}
          data-done={i < active}
          data-error={active === i && error}
        >
          <span>{i < active ? <Check aria-label="已完成" role="img" size={14} /> : i + 1}</span>
          {onChange && i < active ? (
            <Button size="sm" variant="quiet" onClick={() => onChange(i)}>
              {name}
            </Button>
          ) : (
            <span>
              {name}
              {error && i === active ? ' · 需修正' : ''}
            </span>
          )}
        </li>
      ))}
    </ol>
  )
}
