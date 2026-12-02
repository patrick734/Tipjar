"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { isAddress } from "viem";
import { useRecipient } from "@/lib/tips";
import { Section } from "./ui";

const input = "num h-11 min-w-0 flex-1 border border-line bg-panel-2 px-3 text-[13px] outline-none focus:border-gold/60";

/** Find a coin's jar, or a wallet / .ely name to tip. */
export function Start() {
  const router = useRouter();
  const [coin, setCoin] = useState("");
  const [who, setWho] = useState("");
  const r = useRecipient(who);
  return (
    <Section id="tip" index="01" title="Tip someone">
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <span className="label">A coin&apos;s team · paste the coin&apos;s address</span>
          <div className="mt-2 flex gap-2">
            <input value={coin} onChange={(e) => setCoin(e.target.value.trim())} placeholder="0x… any coin launched on Montra" spellCheck={false} className={input} />
            <button onClick={() => router.push(`/coin/${coin}`)} disabled={!isAddress(coin)} className="btn btn-gold h-11">
              Open jar
            </button>
          </div>
          <p className="mt-1.5 text-[12px] text-muted">Every Montra coin has a jar. Tips go straight to the wallet that launched the coin.</p>
        </div>
        <div>
          <span className="label">A person · wallet or .ely name</span>
          <div className="mt-2 flex gap-2">
            <input value={who} onChange={(e) => setWho(e.target.value.trim())} placeholder="0x… or name.ely" spellCheck={false} className={input} />
            <button onClick={() => r.wallet && router.push(`/to/${r.wallet}`)} disabled={!r.wallet} className="btn btn-gold h-11">
              Open jar
            </button>
          </div>
          <p className="num mt-1.5 text-[12px] text-muted">
            {r.loading ? "Looking up…" : r.error ? <span className="text-amber">{r.error}</span> : r.label ? `${r.label} → ${r.wallet}` : "Tips go straight to that wallet."}
          </p>
        </div>
      </div>
    </Section>
  );
}
