import React from 'react'

export function PluginIcon({
  size = 40,
  mono = false,
  className,
  style,
}: {
  size?: number
  mono?: boolean
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{
        ...(className ? { flexShrink: 0 } : { borderRadius: size >= 28 ? 9 : 5, flexShrink: 0 }),
        ...style,
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="loomy-bg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={mono ? '#3f3f46' : '#0f766e'} />
          <stop offset="100%" stopColor={mono ? '#27272a' : '#2563eb'} />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="9" fill="url(#loomy-bg)" />
      <path
        d="M13 11.5v17h14"
        stroke="#ffffff"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25.5" cy="14" r="3.2" fill={mono ? '#d4d4d8' : '#34d399'} />
    </svg>
  )
}
