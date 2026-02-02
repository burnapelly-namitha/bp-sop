"use client"

import Link from "next/link"
import Image from "next/image"

interface LogoProps {
  className?: string
  height?: number
  width?: number
}

export function Logo({ className, height = 32, width }: LogoProps) {
  // favicon.svg viewBox: 328 x 360, aspect ratio ≈ 0.91
  const aspectRatio = 328 / 360
  const calculatedWidth = width || height * aspectRatio

  return (
    <Link href="/" className={`flex items-center ${className || ""}`}>
      <div className="relative" style={{ height, width: calculatedWidth }}>
        <Image
          src="/favicon.svg"
          alt="Logo"
          fill
          className="object-contain"
          priority
        />
      </div>
    </Link>
  )
}
