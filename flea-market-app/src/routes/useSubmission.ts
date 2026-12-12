import { useEffect, useRef, useState } from 'react'

type Submission<T> = {
  request: (signal: AbortSignal) => Promise<T>
  onSuccess: (result: T) => void
  onError: (cause: unknown) => void
}

export function useSubmission() {
  const active = useRef<AbortController | null>(null)
  const [pending, setPending] = useState(false)

  useEffect(() => () => active.current?.abort(), [])

  async function submit<T>({ request, onSuccess, onError }: Submission<T>) {
    if (active.current) return
    const controller = new AbortController()
    const { signal } = controller
    active.current = controller
    setPending(true)

    try {
      const result = await request(signal)
      if (!signal.aborted) onSuccess(result)
    } catch (cause) {
      if (!signal.aborted) onError(cause)
    } finally {
      active.current = null
      if (!signal.aborted) setPending(false)
    }
  }

  return { pending, submit }
}
