import React from 'react'
import { LOOMY_PLUGIN_ICON } from './icon.ts'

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
    <img
      src={LOOMY_PLUGIN_ICON}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className={className}
      style={{
        display: 'block',
        objectFit: 'contain',
        flexShrink: 0,
        ...(mono ? { filter: 'grayscale(1) contrast(1.1)' } : {}),
        ...(className ? {} : { borderRadius: Math.max(4, Math.round(size * 0.18)) }),
        ...style,
      }}
      draggable={false}
    />
  )
}
