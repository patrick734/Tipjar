"use client";

import type { Address } from "viem";
import { useReadContract, useReadContracts } from "wagmi";
import { ELYSIUM, IS_LIVE, SITE } from "@/config/site";
import { erc20Abi } from "@/lib/abis";
import { amount as fmt } from "@/lib/format";
import { jar, lastIds, useTips, ZERO } from "@/lib/tips";
import { TipList } from "./tip-list";
import { Section, Stat } from "./ui";

/** Coin tickers for a set of coins. */
export function useTickers(coins: readonly Address[]) {
  const list = [...new Set(coins.filter((c) => c !== ZERO).map((c) => c.toLowerCase()))] as Address[];
  const q = useReadContracts({
    allowFailure: true,
    contracts: list.map((address) => ({ address, abi: erc20Abi, functionName: "symbol" as const, chainId: ELYSIUM.id })),
    query: { enabled: list.length > 0, staleTime: 300_000 },
  });
  return (c: Address) => {
    const s = q.data?.[list.indexOf(c.toLowerCase() as Address)]?.result as string | undefined;
    return s ? `$${s}` : undefined;
  };
}

/** The latest tips everywhere, with running totals. */
export function Feed() {
  const count = useReadContract({ ...jar, functionName: "tipCount", query: { enabled: IS_LIVE, refetchInterval: 15_000 } }).data as bigint | undefined;
  const { tips, isLoading } = useTips(lastIds(count, SITE.feedSize));
  const ticker = useTickers(tips.map((t) => t.coin));
  const shown = tips.reduce((s, t) => s + t.amount, 0n);
  return (
    <Section id="feed" index="02" title="Latest tips">
      {!IS_LIVE ? (
        <p className="text-sm text-muted">Tips show here once Tipjar is live.</p>
      ) : isLoading || count == null ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : !tips.length ? (
        <p className="text-sm text-muted">No tips yet. Be the first above.</p>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <Stat label="Tips sent" value={String(count)} />
            <Stat label={`HYPE in the last ${tips.length}`} accent="gold" value={fmt(shown)} />
            <Stat label="Coins tipped (recent)" accent="sea" value={String(new Set(tips.filter((t) => t.coin !== ZERO).map((t) => t.coin.toLowerCase())).size)} />
          </div>
          <TipList tips={tips} coinLabel={ticker} />
        </div>
      )}
    </Section>
  );
}
