"use client"

import Link from "next/link"

export function Footer() {
  return (
    <footer className="bg-muted/30 border-t py-12">
      <div className="container">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <p className="text-sm text-muted-foreground">
            Built by and for the Accenture Emerging Tech Innovation team.
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="https://github.com/samuel-yang1/eti-starter-project"
              target="_blank"
              rel="noreferrer"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              GitHub
            </Link>
            <Link
              href="mailto:samuel.yang@accenture.com"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Get Support
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
