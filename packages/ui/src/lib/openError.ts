import { toast } from 'sonner';

/** What serve() says when another Trove holds the source: its kind and address. */
export function alreadyServed(message: string): { kind: string; url: string } | null {
  const m = /already serving this (repository|folder) at (http:\/\/127\.0\.0\.1:\d+)/.exec(message);
  return m ? { kind: m[1]!, url: m[2]! } : null;
}

/**
 * Why a source did not open. One another Trove holds gets a button to that one (the desktop opens it in the
 * browser), in place of serve's command-line advice.
 */
export function openError(e: unknown) {
  const message = e instanceof Error ? e.message : String(e);
  const other = alreadyServed(message);
  if (!other) return void toast(message);
  toast(`This ${other.kind} is open in another Trove`, { id: other.url, duration: 15_000, action: { label: 'Open in browser', onClick: () => window.open(other.url) } });
}
