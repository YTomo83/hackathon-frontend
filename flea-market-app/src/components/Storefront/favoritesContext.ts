import { createContext, useContext } from 'react'

export const FavoritesContext = createContext<{
  ids: string[]
  toggle: (id: string) => void
}>({ ids: [], toggle: () => {} })

export function useFavorites() {
  return useContext(FavoritesContext)
}
