"use client";

import { useQuery } from "@tanstack/react-query";
import { getAddress, isAddress, type Address } from "viem";
import { useReadContract, useReadContracts } from "wagmi";
import { ELYSIUM, IS_LIVE, SITE } from "@/config/site";
import { elyResolverAbi, elyReverseAbi, erc20Abi, montraCoinAbi, tipjarAbi } from "./abis";

export const ZERO = "0x0000000000000000000000000000000000000000" as Address;
export const jar = { address: SITE.addresses.tipjar as Address, abi: tipjarAbi, chainId: ELYSIUM.id } as const;

export type Tip = { id: bigint; from: Address; coin: Address; to: Address; time: number; amount: bigint; message: string };

/** Reads tips by id (newest first if the ids are). */
export function useTips(ids: readonly bigint[]) {
  const q = useReadContract({ ...jar, functionName: "getTips", args: [ids as bigint[]], query: { enabled: IS_LIVE && ids.length > 0, refetchInterval: 15_000 } });
  const tips: Tip[] = ((q.data as unknown[] | undefined) ?? []).map((r, i) => {
    const t = r as Record<string, unknown>;
    return { ...(t as unknown as Tip), id: ids[i], time: Number(t.time) };
  });
  return { tips, refetch: q.refetch, isLoading: q.isLoading && ids.length > 0 };
}

export const lastIds = (count: bigint | undefined, n: number) => {
  const c = Number(count ?? 0n);
  return Array.from({ length: Math.min(c, n) }, (_, i) => BigInt(c - 1 - i));
};
export const newest = (ids: readonly bigint[] | undefined, n: number) => [...(ids ?? [])].slice(-n).reverse();

export const ipfsUrl = (u: string) => (u.startsWith("ipfs://") ? SITE.ipfsGateway + u.slice(7).replace(/^ipfs\//, "") : /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : null);

export type CoinInfo = { name?: string; symbol?: string; creator?: Address; image?: string | null; description?: string; isCoin: boolean; loading: boolean };

/** A coin's name, ticker and creator from the chain, and its image and description from its Montra metadata. */
export function useCoin(coin?: Address): CoinInfo {
  const on = !!coin && isAddress(coin);
  const reads = useReadContracts({
    allowFailure: true,
    contracts: [
      { address: coin as Address, abi: erc20Abi, functionName: "name", chainId: ELYSIUM.id },
      { address: coin as Address, abi: erc20Abi, functionName: "symbol", chainId: ELYSIUM.id },
      { address: coin as Address, abi: montraCoinAbi, functionName: "creator", chainId: ELYSIUM.id },
      { address: coin as Address, abi: montraCoinAbi, functionName: "tokenURI", chainId: ELYSIUM.id },
    ],
    query: { enabled: on, staleTime: 300_000 },
  });
  const r = reads.data;
  const uri = r?.[3]?.result as string | undefined;
  const meta = useQuery({
    queryKey: ["coin-meta", uri],
    enabled: !!uri && !!ipfsUrl(uri),
    staleTime: 3_600_000,
    retry: 1,
    queryFn: async () => {
      const res = await fetch(ipfsUrl(uri!)!, { referrerPolicy: "no-referrer" });
      if (!res.ok) throw new Error(String(res.status));
      const j = (await res.json()) as { image?: string; description?: string };
      return { image: typeof j.image === "string" ? ipfsUrl(j.image) : null, description: typeof j.description === "string" ? j.description.slice(0, 600) : undefined };
    },
  });
  const creator = r?.[2]?.result as Address | undefined;
  return {
    name: r?.[0]?.result as string | undefined,
    symbol: r?.[1]?.result as string | undefined,
    creator,
    image: meta.data?.image,
    description: meta.data?.description,
    isCoin: !!creator && creator !== ZERO,
    loading: on && reads.isLoading,
  };
}

/** Primary .ely names for a set of wallets (missing = none). */
export function useNames(wallets: readonly Address[]) {
  const list = [...new Set(wallets.map((w) => w.toLowerCase()))] as Address[];
  const q = useReadContracts({
    allowFailure: true,
    contracts: list.map((a) => ({ address: SITE.elyNames.reverse, abi: elyReverseAbi, functionName: "nameOf" as const, args: [a] as const, chainId: ELYSIUM.id })),
    query: { enabled: list.length > 0, staleTime: 300_000 },
  });
  const names: Record<string, string> = {};
  list.forEach((a, i) => {
    const n = q.data?.[i]?.result as string | undefined;
    if (n) names[a] = `${n}.ely`;
  });
  return (a: string) => names[a.toLowerCase()];
}

/** Turns what was typed (a wallet, or a name.ely) into a wallet. */
export function useRecipient(input: string): { wallet?: Address; label?: string; error?: string; loading: boolean } {
  const raw = input.trim();
  const label = raw.toLowerCase().endsWith(".ely") ? raw.slice(0, -4).toLowerCase() : null;
  const q = useReadContract({
    address: SITE.elyNames.resolver,
    abi: elyResolverAbi,
    functionName: "resolve",
    args: [label ?? ""],
    chainId: ELYSIUM.id,
    query: { enabled: !!label && /^[a-z0-9-]{1,63}$/.test(label) },
  });
  if (!raw) return { loading: false };
  if (isAddress(raw)) return { wallet: getAddress(raw), loading: false };
  if (!label) return { error: "Enter a wallet (0x…) or a name ending in .ely.", loading: false };
  if (q.isLoading) return { loading: true };
  const w = q.data as Address | undefined;
  if (!w || w === ZERO) return { error: `${raw} isn't registered or doesn't point to a wallet.`, loading: false };
  return { wallet: w, label: `${label}.ely`, loading: false };
}

/** Top tippers in a set of tips: total per sender, biggest first. */
export function topTippers(tips: readonly Tip[], n = 5) {
  const by = new Map<string, [Address, bigint]>();
  for (const t of tips) {
    const k = t.from.toLowerCase();
    by.set(k, [t.from, (by.get(k)?.[1] ?? 0n) + t.amount]);
  }
  return [...by.values()].sort((a, b) => (b[1] > a[1] ? 1 : -1)).slice(0, n);
}

export function ago(t: number, now: number): string {
  const s = Math.max(0, now - t);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
