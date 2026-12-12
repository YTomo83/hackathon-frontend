import { createPath, useLocation } from 'react-router'
import { authPath } from './paths'

export function useLoginPath() {
  return authPath('login', createPath(useLocation()))
}
