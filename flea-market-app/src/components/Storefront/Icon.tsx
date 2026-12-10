const shapes = {
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></>,
  heart: <path d="M20.8 4.9a5.2 5.2 0 0 0-7.4 0L12 6.3l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4l1.4 1.4 7.4 7.4 7.4-7.4 1.4-1.4a5.2 5.2 0 0 0 0-7.4Z" />,
  cart: <><path d="M2 3h3l2.4 11h11.3l2.3-8H5.7" /><circle cx="9" cy="19" r="1.5" /><circle cx="18" cy="19" r="1.5" /></>,
  user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" /></>,
  users: <><circle cx="9" cy="7" r="3" /><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-15a3 3 0 0 1 0 6m1 3a4 4 0 0 1 4 4v2" /></>,
  message: <path d="M21 12a7 7 0 0 1-7 7h-3l-6 3v-5a7 7 0 0 1-2-5V9a6 6 0 0 1 6-6h6a6 6 0 0 1 6 6Z" />,
  send: <path d="M21 3 3 10l7 4 4 7 7-18ZM10 14 21 3" />,
  check: <path d="m5 12 4 4 10-10" />,
  history: <><path d="M3 12a9 9 0 1 1 2.5 6.2M3 6v6h6m3-5v5l3 2" /></>,
  tag: <><path d="M20.5 13.5 13 21l-9-9V4h8l8.5 8.5a.7.7 0 0 1 0 1Z" /><circle cx="8.5" cy="8.5" r="1.25" /></>,
  logout: <><path d="M12 4H5v16h7m2-8h8m-4-4 4 4-4 4" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  arrow: <path d="M3 12h17m-6-6 6 6-6 6" />,
  back: <path d="M21 12H4m6-6-6 6 6 6" />,
  diagonal: <path d="M6 18 18 6M9 6h9v9" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  keyboard: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M7 5v14m5-14v14m5-14v14M9.5 5v7m5-7v7" /></>,
  pads: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  sliders: <path d="M5 3v4m0 4v10m7-18v10m0 4v4m7-18v4m0 4v10M2 7h6m1 10h6m1-6h6" />,
  interface: <><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="8" cy="12" r="2" /><path d="M14 10h4m-4 4h4" /></>,
  headphones: <><path d="M3 13v-2a9 9 0 0 1 18 0v2" /><rect x="3" y="12" width="4" height="8" rx="2" /><rect x="17" y="12" width="4" height="8" rx="2" /></>,
  wave: <path d="M2 12h4l2-6 4 13 4-14 2 7h4" />,
}

export type IconName = keyof typeof shapes

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="store-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {shapes[name]}
    </svg>
  )
}
