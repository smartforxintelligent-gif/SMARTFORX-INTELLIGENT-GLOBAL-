# Security Summary

This application was reviewed and hardened across authentication boundaries, wallet and checkout flows, security headers, HTML/CSV exports, and client link handling to ensure reliable, defense-in-depth protection without disrupting signed-in users, Store Reviewer workflows, or Owner operations.

## Key Safeguards Applied

- **Wallet & Financial Isolation**: Unauthenticated requests can no longer inspect, hijack, or deposit into wallets via client-supplied `X-Wallet-Client-Id` headers. Visitors receive a read-only preview state (`GUEST-PREVIEW`), while wallet deposits and currency conversions strictly require an authenticated Owner, Team Session, or Account token and carry `no-store` caching headers.
- **Checkout & Buyer Identity Protection**: Payment checkout and in-app purchase verification now block non-Owner callers from submitting transactions under the designated Owner email or another user's registered account email.
- **Audit Log & Support Ticket Hardening**: Public workspace scaling audit entries no longer accept untrusted `actor` or `detail` overrides, support ticket references use higher-entropy 8-hex-character identifiers (`CARE-XXXXXXXX`), and ticket lookups use tighter brute-force rate limiting.
- **HTTP Headers, Error Redaction & Translation Protection**: Both development and production environments now enforce `frame-ancestors` framing restrictions, `object-src 'none'`, `X-Download-Options: noopen`, `Strict-Transport-Security` over HTTPS, redacted fallback error messages on AI handlers, and firewall payload screening plus per-minute rate limiting on batch translation requests.
- **Legal Page & Export Safety**: Server-rendered legal HTML templates escape all interpolated fields, CSV exports neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`), and dynamic external links, mailto links, and download URLs are validated against strict protocol allowlists via `safeUrl.ts`.

---

## PoC Verification

All patched protections and normal authenticated workflows were verified end-to-end against an isolated server instance (`PORT=4019`) and unit assertions (`ALL_SECURITY_POC_CHECKS_PASSED`):

1. **Client Link & Download Protocol Guards (`src/utils/safeUrl.ts`)**:
   - Rejected `javascript:alert(1)` and `data:text/html,<script>alert(1)</script>` payloads (`undefined`), while allowing valid `https://` links, valid `mailto:` addresses, and `data:image/png;base64,...` downloads.
2. **CSV Formula Escaping (`src/utils/qrAndExport.ts`)**:
   - Verified payloads such as `=cmd|" /C calc"!A0`, `+1+1`, and `@SUM(1,2)` are prefixed with `'` and safely quoted before export.
3. **Security Headers & Guest Wallet Isolation (`GET /api/wallet/summary`, `POST /api/wallet/topup`, `POST /api/wallet/convert`)**:
   - Confirmed `Cache-Control: no-store`, `X-Download-Options: noopen`, and `Content-Security-Policy` (`frame-ancestors`) headers are present, forged `X-Wallet-Client-Id` headers return `GUEST-PREVIEW` (`isGuestPreview: true`), and unauthenticated balance mutations are rejected (`401`/`403`).
4. **Translation Endpoint Firewall (`POST /api/i18n/translate-batch`)**:
   - Confirmed `<script>alert(1)</script>` inside translation arrays is blocked (`400`) under firewall inspection and protected by rate limiting.
5. **Protected Email Anti-Impersonation (`POST /api/payments/checkout`)**:
   - Confirmed a non-Owner session attempting checkout using the Owner email is rejected (`403`).
6. **Support Reference Entropy & Authenticated Wallet Flow (`POST /api/support/tickets`, `POST /api/sessions/reviewer-login`)**:
   - Confirmed new support tickets issue 8-hex-character `CARE-[0-9A-F]{8}` codes and verified an authenticated Store Reviewer session can deposit into its own isolated wallet cleanly (`201 Created`).
