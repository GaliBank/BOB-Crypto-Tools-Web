# BOB Crypto Tools 4.1 — Public Web Beta

Free read-only multichain crypto tools by GaliBank. Installable PWA for iPhone, Android and desktop. No account, payments, wallet connection, signing, analytics or blockchain transactions.

## What's new in 4.1
- Existing BOB artwork and dark responsive interface; cross-chain spread on Home and Markets.
- Decimal display for very small USD quotes, up to 6 significant digits below $1.
- English/Italian switch and optional refresh every two minutes while visible; no background service.
- NAT9481 calculator using the latest successful quote (at most five minutes old).
- Locally observed USD and percentage price history (1h, 24h, 7d, all; at most 10,080 observations).
- Major coin favorites (BTC, ETH, BNB, SOL); up to 20 scanner token favorites.
- Up to 10 public BSC/Solana wallet addresses, local labels, exact balances, last balance change log and indicative NAT valuation.
- Scanner with token supply, decimals, tracked pool liquidity and 24h volume; not a security audit.
- Community links and local data controls.

Quotes are provided by public DEX Screener/GeckoTerminal and CoinGecko endpoints, on-chain lookups by PublicNode RPC. No API key, server, paid plan or npm dependencies. Public provider limits apply. Market data is not an executable quote, and the spread excludes fees/slippage/bridge costs. Quote age is measured from retrieval, not guaranteed provider freshness. Local history is not exchange candle history. Exact on-chain balances use integer arithmetic; monetary estimates are approximate. No background monitoring.

## Deploy
See SETUP_IT.md. This package preserves CNAME bob.galibankonline.org, the PWA identity, local storage keys and original icon. Keep the existing repository and domain; no DNS modifications. Update all files together. No actual deployment was performed in preparing this version.

## Test
`node --test tests/*.test.cjs` (9 tests, no dependencies). This includes mocked API/data, core math, and a mocked DOM flow including 4.0 data migration. Not a real browser or live API test. Optional `node tests/ui-smoke.cjs` requires Playwright and a working Chromium executable (`CHROMIUM_PATH` or installed Playwright browser). Before announcing, check on real iPhone Safari / installed PWA and desktop, including service worker update, CORS and live sources.

## Privacy
Addresses, labels, favorites, balance snapshots, balance change logs and price history are kept in local browser storage, separately from the native iOS app. RPC requests transmit the public address; API providers receive normal network metadata. Browser storage can be evicted. Never submit private keys or recovery phrases. Local data can be cleared in BOB Hub. Support: info@galibankonline.org.
