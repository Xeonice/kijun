import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useGuide } from '../data'

// A page follows viewport media queries. Give it a viewport of its own,
// keeping the CSF instance, live controls, and exported examples identical.
export function ExampleViewport({
  children,
  title,
  queueOnly = false,
}: {
  children: ReactNode
  title: string
  queueOnly?: boolean
}) {
  const host = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const [target, show] = useState<HTMLElement | null>(null)
  const { mode } = useGuide()
  useLayoutEffect(() => {
    const wrap = host.current!
    const node = frame.current!
    const doc = node.contentDocument!
    const parent = wrap.ownerDocument
    doc.documentElement.lang = 'zh-CN'
    doc.title = title
    doc.body.className = 'g-preview-body'
    // Include the actual installed rules in the standalone file, static build
    // and Vite preview without a second component bundle or external request.
    // Copy their source. A rule read back from the browser has lost every shorthand
    // that uses a variable and is followed by one of its longhands.
    const sheets = Array.from(parent.styleSheets, (sheet) => {
      if (sheet.href) {
        const link = doc.createElement('link')
        link.rel = 'stylesheet'
        link.href = sheet.href
        return link
      }
      const style = doc.createElement('style')
      style.textContent =
        sheet.ownerNode?.textContent || Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n')
      return style
    })
    // The site sets a smaller root size for itself. An application keeps the browser's.
    const page = doc.createElement('style')
    page.textContent =
      'html,body{margin:0;padding:0;background:var(--ah-bg-canvas);color:var(--ah-text-primary)} html{font-size:initial} body{font:var(--ah-type-body)/var(--ah-line-body) var(--ah-font-sans)}'
    doc.head.append(...sheets, page)
    const mount = doc.createElement('div')
    doc.body.append(mount)
    const resize = () => {
      const available = wrap.clientWidth
      if (!available) return
      const desktop = available >= 680
      const width = desktop ? Math.max(1120, available) : Math.max(320, available)
      const height = desktop ? 720 : 760
      const scale = available / width
      Object.assign(node.style, {
        width: width + 'px',
        height: height + 'px',
        transform: 'scale(' + scale + ')',
      })
      wrap.style.height =
        Math.ceil((desktop && queueOnly ? Math.min(height * 0.75, 512) : height) * scale) + 'px'
    }
    // The host's height follows its width. Batch writes outside the observer's
    // own delivery cycle, otherwise changing breakpoints can trigger a resize loop.
    const view = parent.defaultView!
    let next: number | undefined
    const observer = new ResizeObserver(() => {
      if (next !== undefined) return
      next = view.requestAnimationFrame(() => {
        next = undefined
        resize()
      })
    })
    observer.observe(wrap)
    resize()
    // Show the example once its styles are in place. Only a built Storybook has to load them.
    const links = sheets.filter((sheet) => sheet.localName === 'link')
    let open = true
    const ready = () => open && show(mount)
    if (links.length)
      void Promise.all(links.map((link) => new Promise((done) => (link.onload = link.onerror = done)))).then(
        ready,
      )
    else ready()
    return () => {
      open = false
      observer.disconnect()
      if (next !== undefined) view.cancelAnimationFrame(next)
      for (const node of [...sheets, page, mount]) node.remove()
    }
  }, [queueOnly, title])
  useLayoutEffect(() => {
    if (target) target.ownerDocument.documentElement.dataset.theme = mode
  }, [target, mode])
  return (
    <div ref={host} data-surface="example" className="g-page-viewport">
      <iframe title={title + ' · 交互预览'} ref={frame} />
      {target && createPortal(children, target)}
    </div>
  )
}
