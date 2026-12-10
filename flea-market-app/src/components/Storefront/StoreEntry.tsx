import { Link, type LinkProps } from 'react-router'
import { Icon, type IconName } from './Icon'

export function StoreEntry({ to, state, icon, children }: Pick<LinkProps, 'to' | 'state' | 'children'> & { icon: IconName }) {
  return (
    <Link className="store-entry" to={to} state={state}>
      <span className="store-entry-icon"><Icon name={icon} /></span>
      <span className="store-entry-copy">{children}</span>
      <span className="store-entry-arrow"><Icon name="arrow" /></span>
    </Link>
  )
}
