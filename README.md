# Tipjar ($TIP)

A tip jar for every coin on **Elysium mainnet** (chain 99901). Tip the team behind any coin launched on Montra, or any
wallet or .ely name, with HYPE and a short public message. Each tip goes straight to its recipient in the same
transaction.

| Folder | What's in it |
|---|---|
| `contracts/` | Foundry: `Tipjar`, `TipFeeVault`, tests (incl. a fuzz test, and a fork test that tips real Montra coins), deploy and verify scripts |
| `web/` | Next.js site: open any coin's jar or any wallet's / .ely name's jar, latest tips, my jar (received / sent), a page per coin (wall, top tippers, tip box) and per wallet, docs |
| `brand/` | Token image, X profile picture and banner |

## The contract

- **tipCoin(coin, message)** reads the coin's `creator()` (every Montra coin records the wallet that launched it) and
  sends that wallet the HYPE, minus the cut. Tokens that don't name a creator are refused. Each coin's tips are its wall
  (`tipsForCoin`, `coinTotal`).
- **tipWallet(to, message)** does the same for any wallet. The site resolves .ely names through ElyNames.
- **Nothing is held.** The cut (`cutBps`, 2% at launch, capped at 5%) goes to the fee vault, and the rest reaches the
  recipient in the same transaction. If a recipient can't receive HYPE, the whole tip reverts.
- **Records.** Every tip is stored with sender, coin, recipient, time, amount and message (up to 200 bytes), and indexed
  per coin, per recipient and per sender, so walls and top-tipper lists are read straight from the chain.
- **Owner:** can change the cut within its cap and the minimum tip (capped at 0.1 HYPE), nothing else.

## Tests

```bash
cd contracts && npm install && forge test        # 6 tests incl. a fuzz test that tips add up and nothing stays in the contract
ELYSIUM_RPC_URL=https://rpc.elysium.kinetiq.xyz forge test --match-contract TipjarFork   # tips real Montra coins ($ROOM, $BDG)
cd ../web && npm install && npm run typecheck && npm run build
```

The site was also tested end to end on a fork of Elysium:
- $ROOM's jar opened from the home page, showing its real name and creator;
- two tips with messages, with the creator receiving 98%, and the wall and top tippers updating;
- an HTML-looking message shown as plain text;
- a token without a creator showing "no jar";
- a wallet tip;
- tipping yourself blocked;
- an unknown .ely name reported;
- the latest-tips feed and "My jar".

## Launch runbook

1. **Deploy** from a fresh wallet: `forge script script/Deploy.s.sol --rpc-url https://rpc.elysium.kinetiq.xyz --broadcast --account <keystore>`.
   Optional env: `OWNER`, `TREASURY`, `CUT_BPS`, `MIN_TIP` (wei).
2. **Verify**: `OWNER=0x… ./script/verify.sh <vault> <tipjar>`.
3. **Fill in `web/src/config/site.ts`** (`tipjar`, `feeVault`) and put the site on Vercel (root `web`).
4. **Before launching $TIP**: `python3 tools/launch-check.py bots` from the Flip repo; afterwards its `report` command.
5. **After $TIP launches**: set `addresses.token`. Its own jar is then `/coin/<token>`.
