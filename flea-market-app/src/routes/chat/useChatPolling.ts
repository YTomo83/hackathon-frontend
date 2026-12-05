import { useCallback, useEffect, useRef } from 'react'

const refreshInterval = 5000

export function useChatPolling(load: (signal: AbortSignal) => Promise<void>) {
  const refresh = useRef<() => void>(() => {})

  useEffect(() => {
    const controller = new AbortController()
    let timer: number | undefined
    let running = false

    function check() {
      window.clearTimeout(timer)
      if (running || document.hidden || controller.signal.aborted) return
      running = true
      void load(controller.signal).finally(() => {
        running = false
        if (!document.hidden && !controller.signal.aborted) timer = window.setTimeout(check, refreshInterval)
      })
    }

    refresh.current = check
    check()
    document.addEventListener('visibilitychange', check)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [load])

  return useCallback(() => refresh.current(), [])
}
