import { useEffect, useRef, useState } from 'react'
import { ListingDescriptionError, requestListingDescription } from '../../api/listingDescription'

type DescriptionGeneration =
  | { status: 'idle' | 'loading' | 'applied' }
  | { status: 'suggested'; description: string }
  | { status: 'error'; message: string }

export function useListingDescription(onApply: (description: string) => void) {
  const [state, setState] = useState<DescriptionGeneration>({ status: 'idle' })
  const pending = useRef<{ controller: AbortController; preserveDescription: boolean } | null>(null)

  useEffect(() => () => pending.current?.controller.abort(), [])

  function cancel() {
    pending.current?.controller.abort()
    pending.current = null
    setState({ status: 'idle' })
  }

  function cancelPending() {
    if (pending.current) cancel()
  }

  function markEdited() {
    if (pending.current) pending.current.preserveDescription = true
    if (state.status === 'applied') setState({ status: 'idle' })
  }

  function apply(description: string) {
    onApply(description)
    setState({ status: 'applied' })
  }

  async function generate(title: string, photo: File, preserveDescription: boolean) {
    if (pending.current) return

    const controller = new AbortController()
    const request = { controller, preserveDescription }
    pending.current = request
    setState({ status: 'loading' })

    try {
      const description = await requestListingDescription(title, photo, controller.signal)
      if (controller.signal.aborted) return

      if (request.preserveDescription) {
        setState({ status: 'suggested', description })
      } else {
        apply(description)
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setState({
          status: 'error',
          message: error instanceof ListingDescriptionError
            ? error.message : '説明文を生成できませんでした。もう一度お試しください。',
        })
      }
    } finally {
      if (pending.current === request) pending.current = null
    }
  }

  return { state, cancel, cancelPending, markEdited, apply, generate }
}
