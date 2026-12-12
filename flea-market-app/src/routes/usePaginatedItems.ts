import { useEffect, useState } from 'react'

type Page<T> = { items: T[]; next_cursor: string | null }
type LoadState = { status: 'loading' | 'ready' } | { status: 'failed'; cause: unknown }

export function usePaginatedItems<T>(load: (cursor: string | null, signal: AbortSignal) => Promise<Page<T>>) {
  const [page, setPage] = useState<Page<T>>({ items: [], next_cursor: null })
  const [request, setRequest] = useState<{ cursor: string | null }>({ cursor: null })
  const [state, setState] = useState<LoadState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    void load(request.cursor, signal).then((result) => {
      if (signal.aborted) return
      setPage((previous) => request.cursor === null ? result : {
        items: [...previous.items, ...result.items],
        next_cursor: result.next_cursor,
      })
      setState({ status: 'ready' })
    }, (cause: unknown) => {
      if (!signal.aborted) setState({ status: 'failed', cause })
    })
    return () => controller.abort()
  }, [load, request])

  function loadPage(cursor: string | null) {
    setState({ status: 'loading' })
    setRequest({ cursor })
  }

  function loadMore() {
    if (page.next_cursor !== null) loadPage(page.next_cursor)
  }

  function retry() {
    loadPage(request.cursor)
  }

  return {
    items: page.items,
    hasMore: page.next_cursor !== null,
    isFirstPage: request.cursor === null,
    loading: state.status === 'loading',
    failure: state.status === 'failed' ? state : null,
    loadMore,
    retry,
  }
}
