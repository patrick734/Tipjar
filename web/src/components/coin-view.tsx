"use client";

import Link from "next/link";
import type { Address } from "viem";
import { useReadContract } from "wagmi";
import { IS_LIVE, SITE } from "@/config/site";
import { explorerAddress } from "@/lib/chain";
import { amount as fmt, short } from "@/lib/format";
import { jar, newest, topTippers, useCoin, useNames, useTips } from "@/lib/tips";
import { CoinArt } from "./coin-art";
import { TipBox } from "./tip-box";
import { TipList } from "./tip-list";
import { Stat } from "./ui";

/** A coin's jar: the coin, its wall of tips, its top tippers, and the tip box. */
export function CoinView({ coin }: { coin: Address }) {
  const c = useCoin(coin);
  const q = { enabled: IS_LIVE, refetchInterval: 15_000 };
  const ids = useReadContract({ ...jar, functionName: "tipsForCoin", args: [coin], query: q });
  const total = useReadContract({ ...jar, functionName: "coinTotal", args: [coin], query: q });
  const { tips, refetch } = useTips(newest(ids.data as bigint[] | undefined, SITE.wallSize));
  const tops = topTippers(tips);
  const name = useNames([...(c.creator ? [c.creator] : []), ...tops.map(([a]) => a)]);
  const label = c.symbol ? `$${c.symbol}'s team` : "the team";
  const refresh = () => Promise.all([ids.refetch(), total.refetch(), refetch()]);

  if (!c.loading && !c.isCoin)
    return (
      <div className="panel p-5 text-[15px] leading-relaxed">
        <p>
          <span className="num">{coin}</span> doesn&apos;t say who launched it, so it has no jar.
        </p>
        <p className="mt-2 text-[13px] text-muted">
          Coins launched on Montra name their creator; other tokens don&apos;t. To tip a person directly,{" "}
          <Link href={`/to/${coin}`} className="text-sea hover:underline">
            open the jar for this address as a wallet
          </Link>
          .
        </p>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="panel p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-4">
          <CoinArt src={c.image} symbol={c.symbol} size={72} />
          <div className="min-w-0 flex-1">
            <span className="label">Tip jar</span>
            <h1 className="mt-1 break-words text-[24px] font-semibold tracking-tight sm:text-[32px]">
              {c.name ?? "…"} <span className="text-gold">{c.symbol ? `$${c.symbol}` : ""}</span>
            </h1>
            {c.description && <p className="mt-1 line-clamp-3 text-[13.5px] leading-relaxed text-soft">{c.description}</p>}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <Stat label="Tipped in all" accent="gold" value={fmt((total.data as bigint | undefined) ?? 0n)} sub="HYPE" />
          <Stat label="Tips" value={String(((ids.data as bigint[] | undefined) ?? []).length)} />
          <Stat label="Goes to" accent="sea" value={c.creator ? (name(c.creator) ?? short(c.creator)) : "…"} sub="the wallet that launched it" />
        </div>
        <p className="num mt-3 text-[11.5px] text-muted">
          Coin{" "}
          <a href={explorerAddress(coin)} target="_blank" rel="noreferrer" className="text-sea hover:underline">
            {coin}
          </a>{" "}
          · creator{" "}
          {c.creator && (
            <Link href={`/to/${c.creator}`} className="hover:text-sea">
              {c.creator}
            </Link>
          )}
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="panel p-4 sm:p-5">
          <span className="label">The wall</span>
          <div className="mt-2">{tips.length ? <TipList tips={tips} showTarget={false} /> : <p className="text-sm text-muted">No tips yet. Leave the first one.</p>}</div>
        </div>
        <div className="space-y-4">
          <div className="panel p-4 sm:p-5">
            <span className="label">Tip {label}</span>
            <div className="mt-3">
              <TipBox coin={coin} label={label} onDone={refresh} />
            </div>
          </div>
          {tops.length > 0 && (
            <div className="panel p-4 sm:p-5">
              <span className="label">Top tippers</span>
              <ol className="num mt-2 space-y-1 text-[12.5px]">
                {tops.map(([a, v], i) => (
                  <li key={a} className="flex justify-between gap-2">
                    <Link href={`/to/${a}`} className="truncate text-soft hover:text-sea">
                      {i + 1}. {name(a) ?? short(a)}
                    </Link>
                    <span className="text-gold">{fmt(v)}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
