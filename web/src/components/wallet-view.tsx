"use client";

import { getAddress, type Address } from "viem";
import { useReadContract } from "wagmi";
import { IS_LIVE, SITE } from "@/config/site";
import { explorerAddress } from "@/lib/chain";
import { amount as fmt, short } from "@/lib/format";
import { jar, newest, useNames, useTips } from "@/lib/tips";
import { useTickers } from "./feed";
import { TipBox } from "./tip-box";
import { TipList } from "./tip-list";
import { Stat } from "./ui";

/** A wallet's jar: tips it received (as a person or as a coin's creator), and the tip box. */
export function WalletView({ account }: { account: Address }) {
  const a = getAddress(account);
  const q = { enabled: IS_LIVE, refetchInterval: 15_000 };
  const ids = useReadContract({ ...jar, functionName: "tipsReceived", args: [a], query: q });
  const sent = useReadContract({ ...jar, functionName: "tipsSent", args: [a], query: q });
  const total = useReadContract({ ...jar, functionName: "receivedTotal", args: [a], query: q });
  const { tips, refetch } = useTips(newest(ids.data as bigint[] | undefined, SITE.wallSize));
  const ticker = useTickers(tips.map((t) => t.coin));
  const name = useNames([a])(a);
  const label = name ?? short(a);
  return (
    <div className="space-y-4">
      <div className="panel p-4 sm:p-5">
        <span className="label">Tip jar of</span>
        <h1 className="mt-1 break-all text-[22px] font-semibold tracking-tight sm:text-[28px]">{name ?? <span className="num">{a}</span>}</h1>
        {name && (
          <a href={explorerAddress(a)} target="_blank" rel="noreferrer" className="num text-[11.5px] text-muted hover:text-sea">
            {a}
          </a>
        )}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <Stat label="Received" accent="gold" value={fmt((total.data as bigint | undefined) ?? 0n)} sub="HYPE" />
          <Stat label="Tips received" value={String(((ids.data as bigint[] | undefined) ?? []).length)} />
          <Stat label="Tips sent" accent="sea" value={String(((sent.data as bigint[] | undefined) ?? []).length)} />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="panel p-4 sm:p-5">
          <span className="label">Tips received</span>
          <div className="mt-2">{tips.length ? <TipList tips={tips} coinLabel={ticker} /> : <p className="text-sm text-muted">No tips yet.</p>}</div>
        </div>
        <div className="panel p-4 sm:p-5">
          <span className="label">Tip {label}</span>
          <div className="mt-3">
            <TipBox to={a} label={label} onDone={() => Promise.all([ids.refetch(), total.refetch(), refetch()])} />
          </div>
        </div>
      </div>
    </div>
  );
}
