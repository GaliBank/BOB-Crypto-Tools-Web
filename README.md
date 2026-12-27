# BOB Crypto Tools 4.0 — Public Web Beta

A free, static, installable web edition of GaliBank's read-only iPhone application. English interface, original BOB artwork and icon. Responsive for mobile and desktop. No account, payment, wallet connection, signature, trading or blockchain transaction.

## Functions
- NAT9481 on BNB Smart Chain and Solana; configured pool quotes, liquidity and 24h volume; DEX Screener with GeckoTerminal fallback.
- BTC, ETH, BNB and SOL via CoinGecko.
- Local price snapshots, one per minute per chain, recorded only after successful requests.
- Up to 10 public wallet addresses; manual balance and NAT9481 checks with PublicNode. Exact integer arithmetic, local change log.
- Read-only token scanner for both chains; supply, decimals and up to eight matched pools. Not an audit, and does not determine token safety.
- BOB Hub: support, privacy, help and local data controls.
- PWA manifest plus local application-shell service worker. Market and blockchain data require internet; API requests are not cached by the service worker.

## Hosting
Serve these static files over HTTPS. No npm installation, server, build command, paid API plan, secret, API key or GitHub Actions runner required. GitHub Pages Free supports a public repository and a custom domain within service limits. This is a free informational showcase, not a commerce site.

Read SETUP_IT.md for the intended separate repository and custom domain. Do not copy iOS signing credentials, other bot files, or private repository contents into it. No CNAME is included by design: configure and verify the domain in GitHub first.

## Local check
With Python installed, run `python -m http.server 8000` from this folder, then open `http://localhost:8000`. Do not open index.html as file:// for a PWA test.
If Node.js is already installed: `node --test tests/api.test.cjs`. No dependencies required.
The mock tests verify request parsing, fallback, exact arithmetic and error handling. They do not prove live API CORS compatibility, actual PWA installation or provider uptime.

## Privacy and limitations
The browser calls public APIs directly, without cookies or a GaliBank server. Market providers and RPC services can rate limit requests or reject browser-origin traffic. Address checks transmit public addresses and normal network metadata to PublicNode. Prices are indicative, not executable quotes; screenshots and local chart points are not financial advice.
No authentication or background monitoring is provided. Data on this device is separate from the native iOS app; browser storage can be cleared or evicted. The user can delete local data in BOB Hub.
Support: info@galibankonline.org.
