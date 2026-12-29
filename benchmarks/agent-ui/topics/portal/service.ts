import rows from './deployments.json'

export type Page = Readonly<{ id: string; name: string; address: string; allowed: boolean }>
export type System = Readonly<{
  id: string
  domain: string
  name: string
  summary: string
  external: string | null
  pages: readonly Page[]
}>
export type Status = Readonly<{ state: string; pending: number }>

export const systems: readonly System[] = rows
const requests = new Map<string, number>()
// Deterministic simulated service. The request event is observation only.
export async function fetchStatus(id: string): Promise<Status> {
  const index = rows.findIndex((row) => row.id === id)
  if (index < 0) throw new Error('没有这个系统')
  const count = (requests.get(id) ?? 0) + 1
  requests.set(id, count)
  window.dispatchEvent(new CustomEvent('fixture:request', { detail: { id, count } }))
  await new Promise((done) => setTimeout(done, 90 + index * 35))
  // One system is unavailable at first. The others must not wait for it.
  if (id === 'repair' && count === 1) throw new Error('服务暂时不可用')
  return rows[index].status
}
