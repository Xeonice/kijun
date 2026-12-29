// A lost width or a broken grid squeezes a sentence into one character per line.
// Rendering, contrast and overflow checks all pass in that state, so look at the lines themselves.
export function squeezedText(root: HTMLElement) {
  const found: string[] = []
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent!.trim()
    if (text.length < 4 || !node.parentElement!.checkVisibility({ visibilityProperty: true })) continue
    const range = root.ownerDocument.createRange()
    range.selectNodeContents(node)
    // Screen reader text is clipped to one pixel on purpose.
    if (range.getBoundingClientRect().width <= 1) continue
    const lines = new Set(Array.from(range.getClientRects(), (line) => Math.round(line.top))).size
    if (lines >= 3 && text.length / lines < 2) found.push(text)
  }
  return found
}
