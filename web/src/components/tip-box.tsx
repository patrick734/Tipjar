"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { parseEther, type Address } from "viem";
import { useAccount, useBalance, usePublicClient, useReadContract, useWriteContract } from "wagmi";
import { ELYSIUM, IS_LIVE, SITE } from "@/config/site";
import { explorerTx } from "@/lib/chain";
import { amount as fmt } from "@/lib/format";
import { confirmed, explain, useReadyWallet } from "@/lib/hooks";
import { jar } from "@/lib/tips";

const chip = (on: boolean) => `chip ${on ? "border-gold/60 text-gold" : "text-muted"}`;
const bytes = (s: string) => new TextEncoder().encode(s).length;

/** Amount + message + send, for a coin's creator or a wallet. */
export function TipBox({ coin, to, label, onDone }: { coin?: Address; to?: Address; label: string; onDone?: () => unknown }) {
  const qc = useQueryClient();
  const pc = usePublicClient({ chainId: ELYSIUM.id });
  const { address } = useAccount();
  const { ensure } = useReadyWallet();
  const { writeContractAsync } = useWriteContract();
  const bal = useBalance({ address, chainId: ELYSIUM.id, query: { enabled: !!address } }).data?.value;
  const cutBps = useReadContract({ ...jar, functionName: "cutBps", query: { enabled: IS_LIVE } }).data as number | undefined;
  const minTip = useReadContract({ ...jar, functionName: "minTip", query: { enabled: IS_LIVE } }).data as bigint | undefined;
  const [amt, setAmt] = useState<string>(SITE.amounts[1]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; tx?: string } | null>(null);
  let value = 0n;
  try {
    value = amt ? parseEther(amt) : 0n;
  } catch {
    value = 0n;
  }
  const self = !!address && !!to && address.toLowerCase() === to.toLowerCase();
  const problems: string[] = [];
  if (minTip != null && value > 0n && value < minTip) problems.push(`The smallest tip is ${fmt(minTip)} HYPE.`);
  if (bal != null && value > bal) problems.push("More than you hold.");
  if (bytes(message) > SITE.limits.message) problems.push(`The message is over ${SITE.limits.message} bytes.`);
  if (self) problems.push("That's your own wallet.");
  const ready = IS_LIVE && (!!coin || !!to) && value > 0n && problems.length === 0 && !busy;

  const send = async () => {
    setMsg(null);
    try {
      setBusy("Preparing…");
      await ensure();
      setBusy("Confirm the tip in your wallet…");
      const hash = coin
        ? await writeContractAsync({ ...jar, functionName: "tipCoin", args: [coin, message.trim()], value })
        : await writeContractAsync({ ...jar, functionName: "tipWallet", args: [to!, message.trim()], value });
      setBusy("Sending…");
      await confirmed(pc!, hash);
      setMsg({ text: `Sent ${amt} HYPE to ${label}.`, tx: hash });
      setMessage("");
      await Promise.all([qc.invalidateQueries(), onDone?.()]);
    } catch (e) {
      setMsg({ text: explain(e) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {SITE.amounts.map((a) => (
          <button key={a} onClick={() => setAmt(a)} className={chip(amt === a)}>
            {a} HYPE
          </button>
        ))}
        <input value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} inputMode="decimal" aria-label="amount" className="num h-6 w-24 border border-line bg-panel-2 px-2 text-[12px] outline-none focus:border-gold/60" />
      </div>
      <div>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={2}
          placeholder="Say something (optional, public, on-chain)"
          className="w-full resize-y border border-line bg-panel-2 p-3 text-[13px] leading-relaxed outline-none focus:border-gold/60"
        />
        <div className="num flex justify-between gap-3 text-[11px] text-dim">
          <span className="min-w-0">
            {cutBps != null && value > 0n ? `${fmt(value - (value * BigInt(cutBps)) / 10_000n)} HYPE reaches ${label}; ${cutBps / 100}% goes to the fee vault` : " "}
          </span>
          <span className="flex-none">
            {bytes(message)}/{SITE.limits.message}
          </span>
        </div>
      </div>
      {problems.length > 0 && <p className="num text-[11.5px] text-amber">{problems[0]}</p>}
      <button onClick={() => void send()} disabled={!ready} className="btn btn-gold h-11 w-full">
        {busy ?? (IS_LIVE ? `Tip ${amt || 0} HYPE` : "Opens at launch")}
      </button>
      {msg && (
        <p className="num text-[12.5px] text-soft">
          {msg.text}{" "}
          {msg.tx && (
            <a href={explorerTx(msg.tx)} target="_blank" rel="noreferrer" className="text-sea hover:underline">
              tx ↗
            </a>
          )}
        </p>
      )}
    </div>
  );
}
