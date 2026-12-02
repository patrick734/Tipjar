"use client";

import { SITE } from "@/config/site";
import { explorerAddress } from "@/lib/chain";
import { Section } from "./ui";

/** What the contracts guarantee, and every address worth checking. */
export function Contracts() {
  const a = SITE.addresses;
  const rows: [string, string][] = [
    ["Tipjar (all tips)", a.tipjar],
    ["Fee vault", a.feeVault],
    ["$" + SITE.brand.ticker + " token", a.token],
  ];
  const rules = [
    "Nothing is held: every tip goes straight to its recipient in the same transaction. If a recipient can't receive HYPE, the whole tip is undone.",
    "A coin's tips go to the wallet the coin itself names as its creator (every Montra coin records it). Tokens that don't name one have no jar.",
    "Each tip is stored with its sender, recipient, amount, time and message, so walls and top-tipper lists are read straight from the chain.",
    "A cut of each tip (2% at launch, never more than 5%) goes to the fee vault; the rest reaches the recipient.",
    "Messages are public and permanent. The site shows them as plain text.",
    "The team can change the cut within its cap and the minimum tip, nothing else.",
  ];
  return (
    <Section id="contracts" index="04" title="Contracts & guarantees">
      <div className="grid gap-5 lg:grid-cols-2">
        <ul className="space-y-2 text-[13.5px] leading-relaxed text-soft">
          {rules.map((r) => (
            <li key={r} className="flex gap-2.5">
              <span className="num text-gold">›</span>
              {r}
            </li>
          ))}
        </ul>
        <div className="divide-y divide-line self-start border border-line">
          {rows.map(([label, addr]) => (
            <div key={label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3.5 py-2.5">
              <span className="text-[13px] text-soft">{label}</span>
              {addr ? (
                <a href={explorerAddress(addr)} target="_blank" rel="noreferrer" className="num break-all text-[11.5px] text-sea hover:underline">
                  {addr} ↗
                </a>
              ) : (
                <span className="num text-[11.5px] text-dim">at launch</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
