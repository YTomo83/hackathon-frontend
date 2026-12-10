const shapes = {
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></>,
  heart: <path d="M20.8 4.9a5.2 5.2 0 0 0-7.4 0L12 6.3l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4l1.4 1.4 7.4 7.4 7.4-7.4 1.4-1.4a5.2 5.2 0 0 0 0-7.4Z" />,
  cart: <><path d="M2 3h3l2.4 11h11.3l2.3-8H5.7" /><circle cx="9" cy="19" r="1.5" /><circle cx="18" cy="19" r="1.5" /></>,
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
