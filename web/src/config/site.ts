/**
 * Every setting for the Tipjar site lives here. Until the contract's address is set, the site shows its pre-launch state.
 */

export const SITE = {
  brand: {
    name: "Tipjar",
    ticker: "TIP",
    tagline: "A tip jar for every coin on Elysium. Tip the team behind any Montra coin, or any wallet or .ely name, with HYPE and a public message.",
  },

  /** On-chain addresses on Elysium mainnet (chain 99901). Empty = not deployed yet. */
  addresses: {
    tipjar: "0x674D204D8D5b53E7e056D7bd1e250b95fE3fed72" as `0x${string}` | "",
    feeVault: "0xffAec3C9b99AC404682eE309c74C6cf832EbdcF9" as `0x${string}` | "",
    /** The $TIP token, once launched on Montra. */
    token: "0x271fcb3cd78139b759604da0e550f6b8a0180131" as `0x${string}` | "",
  },

  /** ElyNames on Elysium, for tipping a .ely name and showing names next to wallets. */
  elyNames: {
    resolver: "0xa4E247B5ACE7c8dCD0215018B296e6FBE2AD0B25" as `0x${string}`,
    reverse: "0xCa82F7456C08E7412F5F861D1eBA488428D9f283" as `0x${string}`,
  },

  /** How ipfs:// links (coin metadata and images) are fetched. */
  ipfsGateway: "https://ipfs.io/ipfs/",
  /** Quick picks for a tip, in HYPE. */
  amounts: ["0.05", "0.1", "0.5", "1"],
  /** How many of the latest tips the feed and each wall read. */
  feedSize: 40,
  wallSize: 60,
  /** Limits the contract enforces (kept here for the form's counter). */
  limits: { message: 200 },

  links: {
    /** The site's own address: share cards and links on X point here. NEXT_PUBLIC_SITE_URL overrides it. */
    site: process.env.NEXT_PUBLIC_SITE_URL || "https://tipjar.example",
    montraTrade: "https://montramarkets.xyz",
    x: "",
    telegram: "",
  },
} as const;

/** Elysium mainnet (Kinetiq's Hyperliquid L2). */
export const ELYSIUM = {
  id: 99901,
  name: "Elysium",
  rpc: process.env.NEXT_PUBLIC_ELYSIUM_RPC_URL || "https://rpc.elysium.kinetiq.xyz",
  explorer: "https://elysium.kinetiq.xyz/explorer",
  multicall3: "0xcA11bde05977b3631167028862bE2a173976CA11" as `0x${string}`,
} as const;

/** Live once the tip jar is set. */
export const IS_LIVE = Boolean(SITE.addresses.tipjar);
