import { useEffect, useState } from 'react'
export function Broken({ id, onOpen }: { id: string; onOpen: (id: string) => void }) {
  useEffect(() => onOpen(id), [id])
  if (!id) return null
  const [note] = useState('')
  return <p>{note}</p>
}
