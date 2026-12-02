"use client";

import Link from "next/link";
import { useState } from "react";
import { useAccount, useReadContract } from "wagmi";
import { IS_LIVE, SITE } from "@/config/site";
import { amount as fmt } from "@/lib/format";
import { jar, newest, useTips } from "@/lib/tips";
import { useTickers } from "./feed";
import { TipList } from "./tip-list";
import { Section } from "./ui";

/** Tips the connected wallet received and sent. */
export function Mine() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"in" | "out">("in");
  const q = { enabled: IS_LIVE && !!address, refetchInterval: 15_000 };
  const inIds = useReadContract({ ...jar, functionName: "tipsReceived", args: [address!], query: q }).data as bigint[] | undefined;
  const outIds = useReadContract({ ...jar, functionName: "tipsSent", args: [address!], query: q }).data as bigint[] | undefined;
  const total = useReadContract({ ...jar, functionName: "receivedTotal", args: [address!], query: q }).data as bigint | undefined;
  const { tips } = useTips(newest(tab === "in" ? inIds : outIds, SITE.wallSize));
  const ticker = useTickers(tips.map((t) => t.coin));
  const chip = (on: boolean) => `chip ${on ? "border-gold/60 text-gold" : "text-muted"}`;
  return (
    <Section
      id="mine"
      index="03"
      title="My jar"
      right={
        <span className="flex gap-1.5">
          <button onClick={() => setTab("in")} className={chip(tab === "in")}>
            Received{inIds ? ` · ${inIds.length}` : ""}
          </button>
          <button onClick={() => setTab("out")} className={chip(tab === "out")}>
            Sent{outIds ? ` · ${outIds.length}` : ""}
          </button>
        </span>
      }
    >
      {!IS_LIVE ? (
        <p className="text-sm text-muted">Your tips show here once Tipjar is live.</p>
      ) : !address ? (
        <p className="text-sm text-muted">Connect your wallet to see the tips you received and sent.</p>
      ) : (
        <div className="space-y-3">
          <p className="num text-[13px] text-soft">
            You&apos;ve received <b className="text-gold">{fmt(total ?? 0n)} HYPE</b> in tips.{" "}
            <Link href={`/to/${address}`} className="text-sea hover:underline">
              Your jar&apos;s page →
            </Link>{" "}
            <span className="text-muted">(share it so people can tip you)</span>
          </p>
          {tips.length ? <TipList tips={tips} coinLabel={ticker} /> : <p className="text-sm text-muted">{tab === "in" ? "No tips received yet." : "You haven't tipped anyone yet."}</p>}
        </div>
      )}
    </Section>
  );
}
