# BOB Crypto Tools 4.3 — Security Edition

Free read-only multichain crypto tools by GaliBank. Installable PWA for iPhone, Android and desktop. No account, payment, wallet connection, signing, analytics or blockchain transactions.

## What's new
- Optional Tok(In) by Dedaub summary for BSC, separate independent owner/getOwner read at one block; original provider flags never overwritten.
- Solana scanner remains metadata/pools only. Backend security is off until properly configured and public usage is confirmed. No secret in frontend.
- Existing 4.2 functionality:

- Original 4.1 artwork, colors, navigation, English/Italian interface and local data retained.
- Home and Markets: three explicitly tracked NAT9481 pools with individually validated USD token price, liquidity, 24-hour volume, provider, retrieval time and pool links.
- Combined liquidity and volume sum the distinct tracked pools. A count of reporting pools makes partial totals explicit; missing data is not zero.
- Reference price, calculator, wallet estimate and indicative cross-chain spread: BSC PancakeSwap V3, Solana Raydium CLMM (CPMM fallback if CLMM unavailable). Local history keeps existing observations; references may change.
- Public DEX Screener and GeckoTerminal token-pool discovery, independent exact-pool fallbacks, and both pair-token addresses checked. Primary/fallback public BSC and Solana read-only RPC for wallet and supply queries.
- Scanner shows tracked NAT pools with the same validated data source logic; generic token scanning remains available.
- BTC, ETH, BNB and SOL CoinGecko quotes; wallet management, favorites, chart, language and automatic refresh retained. OKX Web3 links for both chains in BOB hub.
- Service worker/cache version updated to 4.3, preserving the existing PWA identity, domain and local-storage namespace.

## Tracked pools
| Pool | Address |
|---|---|
| PancakeSwap V3 NAT9481/WBNB (0.25%) | `0x271ec1badb0e239fcc38b318466014c7eb7e8227` |
| Raydium CLMM NAT9481/wSOL (0.25%) | `BQvg1mqRoyUX4cLtJTjYzfKxhgsVn7ETsgrrcJm3Qqfc` |
| Raydium CPMM NAT9481/wSOL | `B7npMM4MAip2E6q19xzPLdf27ZM2K9zt4oVVaiD1h9Hh` |

No hard-coded quotes. Retrieval timestamps are not guaranteed provider quote timestamps. Public APIs may throttle or fail. The dashboard hides expired quotes after five minutes and uses no invented replacement values. Quotes are indicative, not executable, and spread excludes trading and bridge costs. Local price history is not exchange candle history. Exact on-chain balances use integer arithmetic; monetary estimates are approximate. No background monitoring.

## Deploy
See README_SETUP_IT.md in the ZIP root and SETUP_IT.md. CNAME remains bob.galibankonline.org. Keep the existing repository and domain; update all files together. No deployment was performed during preparation.

## Test
`node --test tests/*.test.cjs` — original 13 tests passed using simulated responses and a mocked DOM. Optional `node tests/ui-smoke.cjs` requires Playwright and a working Chromium executable (`CHROMIUM_PATH` or installed Playwright browser). This environment's Chromium executable is unavailable; real-browser validation of 4.3 and live external API/CORS checks remain to be done after deployment. See VALIDATION.txt.

## Privacy
Addresses, labels, favorites, balance snapshots, balance change logs and price history stay in local browser storage, separately from the native iOS app. RPC requests transmit the public address; API providers receive normal network metadata. Browser storage can be evicted. Never submit private keys or recovery phrases. Local data can be cleared in BOB Hub. Support: info@galibankonline.org.
