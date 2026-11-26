import { useEffect, useState, type ReactNode } from 'react'
import { FavoritesContext } from './favoritesContext'

const storageKey = 'oto-loop:favorites'

function readFavorites(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(saved) ? [...new Set(saved.filter((id): id is string => typeof id === 'string'))] : []
  } catch {
    return []
  }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState(readFavorites)

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(ids))
    } catch {
      // ストレージを利用できない場合も、開いている画面では操作できる。
    }
  }, [ids])

  function toggle(id: string) {
    setIds((previous) => previous.includes(id) ? previous.filter((savedId) => savedId !== id) : [id, ...previous])
  }

  return <FavoritesContext.Provider value={{ ids, toggle }}>{children}</FavoritesContext.Provider>
}
