import { Contracts } from "@/components/contracts";
import { Feed } from "@/components/feed";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Mine } from "@/components/mine";
import { Start } from "@/components/start";

export default function Home() {
  return (
    <div id="top">
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-4 px-4 pb-16 sm:px-6">
        <div className="py-8 sm:py-12">
          <span className="label !text-sea">Tip jars on Elysium mainnet</span>
          <h1 className="mt-3 max-w-[900px] text-[32px] font-semibold leading-[1.08] tracking-tight sm:text-[48px]">
            A tip jar for every coin. <span className="text-gold">And for everyone.</span>
          </h1>
          <p className="mt-4 max-w-[700px] text-[15px] leading-relaxed text-soft">
            Tip the team behind any coin launched on Montra, or any wallet or .ely name, with HYPE and a public message. Tips go straight to them in the same transaction, and every
            coin gets a wall of messages and a list of its top tippers.
          </p>
        </div>
        <Start />
        <Feed />
        <Mine />
        <Contracts />
      </main>
      <Footer />
    </div>
  );
}
