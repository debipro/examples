"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export type ExampleEntry = {
  id: string;
  url: string;
  title: string;
  summary: string;
  meta: string;
  codeUrl: string;
};

/**
 * The menu around the examples. It isn't part of any integration: each
 * example renders inside the frame as it would on the merchant's site.
 */
export function ExampleShell({ entries, children }: { entries: ExampleEntry[]; children: ReactNode }) {
  const pathname = usePathname();
  const current = currentEntry(entries, pathname);

  return (
    <div className="shell">
      <nav className="shell-nav">
        <p className="shell-brand">Ejemplos de Debi</p>
        <p className="eyebrow">Checkouts</p>
        <ul>
          {entries.map((entry) => (
            <li key={entry.id}>
              <Link href={entry.url} aria-current={entry.id === current?.id ? "page" : undefined}>
                {entry.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="shell-main">
        {current && (
          <header className="shell-header">
            <div>
              <h1>{current.title}</h1>
              <p className="muted">{current.summary}</p>
              <p className="muted shell-meta">{current.meta}</p>
            </div>
            <a className="button secondary" href={current.codeUrl} target="_blank" rel="noopener noreferrer">
              Ver código
            </a>
          </header>
        )}
        <div className="shell-preview">
          <div className="shell-chrome" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <main className="container">{children}</main>
        </div>
      </div>
    </div>
  );
}

/** The entry whose URL is the longest prefix of the current path. */
function currentEntry(entries: ExampleEntry[], pathname: string): ExampleEntry | undefined {
  return entries
    .filter((entry) => pathname === entry.url || pathname.startsWith(`${entry.url}/`))
    .sort((a, b) => b.url.length - a.url.length)[0];
}
