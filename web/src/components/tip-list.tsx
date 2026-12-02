"use client";

import Link from "next/link";
import type { Address } from "viem";
import { amount as fmt, short } from "@/lib/format";
import { useNow } from "@/lib/hooks";
import { ago, useNames, type Tip } from "@/lib/tips";

/** A wall of tips: who, how much, what they said. Messages are plain text. */
export function TipList({ tips, showTarget = true, coinLabel }: { tips: Tip[]; showTarget?: boolean; coinLabel?: (coin: Address) => string | undefined }) {
  const now = useNow();
  const name = useNames(tips.flatMap((t) => [t.from, t.to]));
  const who = (a: Address) => name(a) ?? short(a);
  if (!tips.length) return null;
  return (
    <div className="divide-y divide-line border border-line">
      {tips.map((t) => (
        <div key={String(t.id)} className="px-3.5 py-3">
          <div className="num flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[12px]">
            <span className="text-muted">
              <Link href={`/to/${t.from}`} className="text-soft hover:text-sea">
                {who(t.from)}
              </Link>
              {showTarget && (
                <>
                  {" → "}
                  {t.coin !== "0x0000000000000000000000000000000000000000" ? (
                    <Link href={`/coin/${t.coin}`} className="text-sea hover:underline">
                      {coinLabel?.(t.coin) ?? `coin ${short(t.coin)}`}
                    </Link>
                  ) : (
                    <Link href={`/to/${t.to}`} className="text-soft hover:text-sea">
                      {who(t.to)}
                    </Link>
                  )}
                </>
              )}
            </span>
            <span>
              <b className="text-gold">{fmt(t.amount)}</b> <span className="text-muted">HYPE · {ago(t.time, now)}</span>
            </span>
          </div>
          {t.message && <p className="mt-1 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-text">{t.message}</p>}
        </div>
      ))}
    </div>
  );
}
