import type { Metadata } from "next";
import { Bullets, DocLayout, type DocSection } from "@/components/doc-layout";
import { ELYSIUM, SITE } from "@/config/site";
import { explorerAddress } from "@/lib/chain";

export const metadata: Metadata = { title: `Docs · ${SITE.brand.name}` };

function A({ address }: { address?: string }) {
  if (!address) return <span className="num text-[12px] text-dim">at launch</span>;
  return (
    <a href={explorerAddress(address)} target="_blank" rel="noreferrer" className="num break-all text-[12px] text-sea hover:underline">
      {address} ↗
    </a>
  );
}

export default function Docs() {
  const t = SITE.brand.ticker;
  const sections: DocSection[] = [
    {
      id: "what",
      title: "What Tipjar does",
      body: (
        <p>
          Tipjar lets you send HYPE with a short public message on Elysium (chain {ELYSIUM.id}): to the team behind any coin launched on Montra, or to any wallet or .ely name. Each tip
          reaches its recipient in the same transaction; nothing is held in between.
        </p>
      ),
    },
    {
      id: "coins",
      title: "A jar for every coin",
      body: (
        <Bullets
          items={[
            <>Every coin launched on Montra records the wallet that launched it. Paste a coin&apos;s address to open its jar: tips go to that wallet.</>,
            <>Each coin&apos;s jar shows its wall of messages, the total tipped and its top tippers, all read from the chain.</>,
            <>Tokens that don&apos;t record a creator have no jar; you can still tip a wallet directly.</>,
          ]}
        />
      ),
    },
    {
      id: "people",
      title: "Tipping people",
      body: <p>Enter a wallet or a .ely name (from ElyNames) to open its jar. Every wallet has a jar page you can share; it lists the tips it has received.</p>,
    },
    {
      id: "token",
      title: `The cut and $${t}`,
      body: <p>A cut of each tip (2% at launch, capped at 5%) goes to the fee vault, which sends it only to the treasury. There&apos;s a small minimum tip. ${t} is Tipjar&apos;s token on Montra.</p>,
    },
    {
      id: "contracts",
      title: "Contracts & addresses",
      body: (
        <div className="space-y-2">
          {[
            ["Tipjar", SITE.addresses.tipjar],
            ["Fee vault", SITE.addresses.feeVault],
            [`$${t} token`, SITE.addresses.token],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-2">
              <span className="text-text">{k}</span>
              <A address={v || undefined} />
            </div>
          ))}
        </div>
      ),
    },
    {
      id: "devs",
      title: "For developers",
      body: (
        <p>
          Read tips with <span className="num">tipCount()</span>, <span className="num">getTips(ids)</span>, <span className="num">tipsForCoin(coin)</span>,{" "}
          <span className="num">tipsReceived(wallet)</span> and <span className="num">tipsSent(wallet)</span>; totals with <span className="num">coinTotal(coin)</span> and{" "}
          <span className="num">receivedTotal(wallet)</span>. A coin&apos;s recipient is <span className="num">creatorOf(coin)</span>. Event: <span className="num">Tipped</span>.
        </p>
      ),
    },
  ];
  return (
    <DocLayout
      label="Docs"
      title={`How ${SITE.brand.name} works`}
      summary={<p>Tip the team behind any Montra coin, or any wallet or .ely name, with HYPE and a public message.</p>}
      sections={sections}
    />
  );
}
