# Latch — AGENTS.md

AI coding agent context for the Latch monorepo.

Root `AGENTS.md` is the single source of truth for coding agents, including local Claude Code and cloud agents. Root `CLAUDE.md` contains only `@AGENTS.md` so Claude Code loads this file.

## Agent Handoff Convention

GitHub issues and pull requests are the handoff log between local Claude Code and cloud agents. Before starting work, check open issues and PRs for an owner label. Do not push to, rebase, or otherwise clobber an active branch owned by the other side.

### Labels

- `owner:claude-code` — active work owned by local Claude Code
- `owner:jarvis-cloud` — active work owned by cloud agents
- `needs:spec` — needs a technical spec or root-cause before coding
- `ready:handoff` — scoped and ready for Claude Code or a cloud agent

### Handoff issue structure

Write each handoff issue (or the PR that continues it) with:

1. **Goal**
2. **Files & entrypoints**
3. **Guardrails & non-goals**
4. **Verification command**
5. **Branch or PR link**

Keep handoff instructions tool-agnostic: repo-relative paths and GitHub links only.

## What is Latch

Latch is a Stellar/Soroban smart account browser extension wallet built with Plasmo.

## Monorepo Layout

```
apps/
  extension/   # Plasmo browser extension (MV3)
  web/         # Landing site (future)
packages/
  types/       # Shared TS types — no runtime code
  stellar/     # Stellar/Soroban client logic (XDR, RPC, tx lifecycle)
  crypto/      # Key derivation + AES-GCM vault — background SW only
  ui/          # Shared React UI components
  sdk/         # Public dapp API (window.latch)
```

## Extension Execution Contexts

| Context        | File                                                         | Rule                                                                                    |
| -------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| Popup          | `apps/extension/src/popup/index.tsx`                         | Primary UI surface. No key material. Sends messages to background.                      |
| Side panel     | `apps/extension/src/sidepanel/index.tsx`                     | Same rules as popup: no key material; messages to background only.                      |
| Background SW  | `apps/extension/src/background/index.ts` (+ `*/handlers.ts`) | ONLY context allowed to hold keys / sign. Message routing is a thin `tryHandle*` chain. |
| Content Script | `apps/extension/src/contents/injector.ts`                    | Proxy only. Bridges dapp ↔ background.                                                  |

**Never import `@latch/crypto` outside the background service worker.**

### Popup vs side panel (feature parity)

- Wallet UX is implemented in **`apps/extension/src/ui/LatchRoot.tsx`** (shell: accounts hydrate, routing, shared portfolio/history, overlays) plus feature **`*RouteViews`** under `apps/extension/src/ui/{swap,send,accounts,dapp,multisig}/` and screens under `apps/extension/src/ui/screens/*`. Route types and WebAuthn mount helpers live in [`apps/extension/src/ui/routing/routes.ts`](apps/extension/src/ui/routing/routes.ts). Both **popup** and **side panel** mount the same `LatchRoot` tree with a `surface` prop (`"popup"` | `"sidepanel"`) for layout only.
- **Do not ship flows that work in one surface but not the other** unless you document an explicit, product-approved exception in this file. Onboarding, passkey create/login, settings, and signing flows must behave the same in popup and side panel.
- Avoid long `await` chains between a **user click** and **`navigator.credentials`** (WebAuthn): transient user activation is easier to lose in the side panel than in the popup; keep pre-credential work minimal.
- **Do not swap the whole route for a generic loading screen** between the click and WebAuthn: unmounting the control that received the gesture can prevent the passkey UI from appearing (especially in the side panel). Keep passkey-related screens mounted and use inline disabled/busy state instead (see `routeKeepsUiMountedForWebauthn` in [`routing/routes.ts`](apps/extension/src/ui/routing/routes.ts)).
- **Send / swap sign the build the user reviewed — and the background holds it.** `BUILD_SEND_TX` / `PREPARE_SWAP_TX` save each build in `chrome.storage.session` (never `local`), keyed by a hash of the request that made it ([`reviewedBuildStore.ts`](apps/extension/src/background/confirm/reviewedBuildStore.ts)). Confirm sends only the draft/quote plus `reviewed: true`; `EXECUTE_SEND_SUBMIT` / `EXECUTE_SWAP_CONFIRM` take the matching build, once, while it is still valid (8 minutes) and priced as shown. Missing, expired, or re-priced → `network_fee_changed`, nothing signed, and the pending outcome settles as `review_again` so a dead popup reopens on the summary/confirm screen. The popup never supplies tx bytes to the signer. First-time rule setup runs before Confirm enables (`RUN_SEND_RULES_SETUP` / `RUN_SWAP_RULES_SETUP`), only when a build reports missing rules.
- **Swap has no separate approve screen.** Confirm Swap signs from the `swap` route: `SwapScreen` reports the quote for the amount on screen (`onQuoteChange`), and `useSwapConfirmQuote` prepares that quote and holds the reviewed build. Swap-rule setup never starts on its own while the user types: when the build needs it, the Confirm click runs `RUN_SWAP_RULES_SETUP` (`runRequiredSetup`), the swap is prepared again, and the user confirms the shown fee with a second click. `swapConfirm` only shows success / failure; `review_again` returns to `swap`. `ConfirmSwapScreen` is archived (on disk, unrouted).
- **Receive is one screen, no token picker.** Every token lands at the smart account's `C…` address, so the `receive` route renders `ReceiveScreen` (QR + Share/Copy) directly. The old select-token → per-token QR flow is archived under `ui/screens/receive/archived/` (on disk, unrouted).
- **Every passkey prompt names the active wallet's passkey.** Signing, approve, "Verify passkey" (Permissions / Signers via `provePasskeyForAccount`), multisig enroll and v1 auth must send a single-credential `allowCredentials` so the OS offers that passkey directly. `runPasskeyBridgeAndWait` refuses an unpinned authentication prompt (`UNPINNED_PASSKEY_MESSAGE`). Only login ("use existing passkey", where the user picks the wallet) passes `discoverable: true`. Pass `accountLabel` so the passkey window shows which wallet is signing.
- **Wallet names survive sign-in.** `createAccount` keeps the local label, then the name this install remembers for the address (`accountLabels.byNetwork`, kept through `DELETE_ACCOUNT`, wiped on `LOGOUT`), then `fallbackLabel` (the passkey's own name from registration, or from auth finish once the API returns it; see [`LATCH_BACKEND_AUTH_FINISH_LABEL.md`](LATCH_BACKEND_AUTH_FINISH_LABEL.md)).
- **WebAuthn / passkey-bridge (popup + side panel)**: Chrome does not reliably complete `navigator.credentials` in the side panel, and the toolbar **action popup** is destroyed when a ceremony window takes focus. Latch **prefetches** `/begin` on Create / Passkey-login screens, then always runs registration/authentication in a small **`tabs/passkey-bridge`** window via [`runWebauthnCredential`](apps/extension/src/ui/webauthn/runWebauthnCredential.ts) → background **`RUN_PASSKEY_BRIDGE`**. Confirm flows (swap/send/dapp/multisig approve) run as background jobs (`EXECUTE_*` / `SIGN_PASSKEY_BUILT_TX`) so setup loops survive popup death; outcomes restore via `latch.pendingWalletOutcome` + `chrome.action.openPopup()` (only when no toolbar popup is open). **Never open a separate window or tab to show a result** — if `openPopup` is refused, the outcome waits in session storage and the next popup open lands on it. The bridge window is ceremony-only and the background closes it when the ceremony settles. Loading / success / failure / Back Home stay in the normal wallet UI — never the bridge. Onboarding full-tab may still use in-page WebAuthn. Both surfaces use the same backend finish calls.

## Tech Stack

- Package manager: pnpm (workspaces)
- Build orchestration: Turbo
- Extension framework: Plasmo (MV3)
- Language: TypeScript strict mode
- React 18

## Key Conventions

- All inter-context communication via `chrome.runtime.sendMessage`
- Message types defined in `@latch/types` (`MessageType`, `BackgroundMessage`, `BackgroundResponse`)
- Network config via `PLASMO_PUBLIC_*` env vars. Outbound HTTP lives in [`apps/extension/src/background/api/*`](apps/extension/src/background/api/); [`backend.ts`](apps/extension/src/background/backend.ts) re-exports the public API. **`PLASMO_PUBLIC_LATCH_API_URL`** defaults to `https://latch-api-4cvn.onrender.com` (mainnet latch-api); **`PLASMO_PUBLIC_LATCH_STAGING_API_URL`** (developer mode / testnet) defaults to `https://latch-api-testnet.onrender.com`. **`PLASMO_PUBLIC_LATCH_MARKET_API_URL`** defaults to `{LATCH_API_URL}/v1` when unset. Local dev: set to `http://localhost:3000` and ensure `apps/extension/package.json` `manifest.host_permissions` includes that origin.
- **Never copy `apps/extension/.env.example` over `apps/extension/.env`.** `.env` is local-only and gitignored; overwriting it destroys developer-specific values. Edit `.env` **manually** when a var must change. CI may still seed from `.env.example` in a clean checkout — that does not authorize agents to clobber an existing local `.env`.
- Stellar network: testnet by default during development
- All icons SVGs should never be written from scratch, prefer importing icons that fit the task.
- Use lucide icons or icon svgs if provided
- Keep UI code clean and modular: avoid large monolithic screen files. Prefer extracting reusable UI building blocks into `apps/extension/src/ui/components/*` or feature-local folders (e.g. `apps/extension/src/ui/swap/components/*`) once a screen grows beyond a few small helpers.
- **Pixel-perfect UI from designs is mandatory**:
  - Do not invent spacing, typography, shadows, gradients, layouts, or components that are not explicitly shown in the design.
  - Prefer using the exact design-provided image/assets when pixel accuracy is required.
  - If any design detail is ambiguous or missing (dimensions, states, interactions), **ask for clarification** before implementing.

## Data fetching & API requests (Plasmo / MV3 best practices)

### Golden rule: fetch in the right context

- **Popup / side panel UI (`apps/extension/src/popup/*`, `apps/extension/src/sidepanel/*`, `apps/extension/src/ui/*`)**: UI-only. No secrets. **Do not** talk to RPCs/APIs directly except for truly public, low-risk reads (and even then, prefer the background for consistency).
- **Content script (`apps/extension/src/contents/*`)**: proxy only. **Never** fetch from the page context and never embed business logic. Bridge dapp ↔ background.
- **Background service worker (`apps/extension/src/background/index.ts` + feature `*/handlers.ts`)**: **the place for network + privileged work**:
  - signing, vault access, key derivation
  - RPC/API requests that depend on user state, authorization, rate-limits, or consistency
  - caching, de-duping, retries/backoff, request cancellation
  - message routing: thin `tryHandle*` chain (accounts, tx, reads, swap, migration, network, dapp, onboarding, plus existing multisig/v1Auth/deposit)

### Architecture: one network “edge” in the background

- **Single entrypoint**: implement all outbound HTTP/RPC calls behind a small background “API layer” (e.g. `apps/extension/src/background/api/*`).
- **UI talks in messages, not URLs**: popup asks for _intent_ (“get balances”, “simulate tx”, “create passkey”) via typed messages; background returns typed responses.
- **No duplicated clients**: avoid creating separate fetch/RPC clients in popup, sidepanel, and background. Centralize in background and expose a message API.

### Fetch implementation guidance (clean + reliable)

- **Use a typed request/response contract**:
  - define message payloads + responses in `@latch/types`
  - keep background handlers narrow and explicit per `MessageType`
- **Make requests cancellable**:
  - popup/side panel sends an optional `requestId` on long reads (balances, history, swap quote)
  - UI calls `CANCEL_REQUEST` with the same id on unmount, account switch, or superseded fetch
  - background registers an `AbortController` per `requestId` and races the **waiter** (not shared inflight I/O) — always `sendResponse({ ok: false, error: { code: 'cancelled' } })` on cancel; never swallow abort without responding
  - **Do not abort shared inflight** Horizon/RPC or quote-cache promises other waiters still need; cancel detaches only the message waiter
  - v1: swap quote provider HTTP is not aborted on cancel (waiter-only); document if extending
  - never cancel WebAuthn / signing mid-ceremony
  - handler template: `withCancellableWaiter(req.requestId, () => runGet…())` in reads/swap handlers; see `requestRegistry.ts` + `requestWaiter.ts`
- **De-dupe in-flight requests**:
  - if multiple UI renders ask for the same resource, background should reuse the same promise keyed by (endpoint, params, network)
- **Cache where it matters**:
  - cache public, frequently-read data (e.g. account state) in background memory with a short TTL
  - persist only non-sensitive derived data (e.g. last-known balances) to `chrome.storage.local` if it improves UX on cold start
- **Handle errors consistently**:
  - background should map low-level errors into a stable, serializable error shape (code/message) for the UI
  - UI should render friendly states and avoid leaking raw stack traces
- **Respect MV3 service worker constraints**:
  - the SW can be suspended; don’t rely on long-lived in-memory state as the only source of truth
  - persist required non-secret state to `chrome.storage.local` and rehydrate as needed

### What NOT to do (networking)

- Don’t fetch from `apps/extension/src/popup/*` or `apps/extension/src/sidepanel/*` for anything that depends on user state, auth, or signing.
- Don’t add fetch logic to content scripts or the injected page bridge.
- Don’t scatter ad-hoc `fetch()` calls across UI components; route them through background handlers.
- Don’t store secrets/tokens in `chrome.storage` from the UI; secrets live only in the vault and are accessed only in background.

### Mainnet data plane (agreed direction)

The target is that clients talk only to latch-api for chain data. Today the background still calls RPC directly (balances, history, swaps, multisig signer reads, simulation) and Horizon (trustlines, G-address existence). Those reads move server-side as the items below land. Don't add new direct chain reads that this list moves server-side.

- **RPC:** the paid mainnet provider lives on latch-api and latch-relayer only. Never put a provider key in `PLASMO_PUBLIC_*`: anything in a client build is public. The extension stays on the public endpoint until its reads move server-side. Compare providers with `node scripts/rpc-probe.mjs <url>`.
- **Prices:** key every price by **contract ID** (XLM = native SAC ID, classic assets = their SAC ID, SEP-41 = the contract). Never look up or compute USD by token code: a spoofed `USDC` would get the real price. Unpriced and hidden tokens never count toward the total.
- **History and token list:** come from a latch-api event worker that stores `transfer` / `mint` / `burn` / `clawback` events for registered wallets. Client-side history from Horizon + `getEvents` is retired once that route exists for the cookie-session API. Tokens nobody curated, added or sent go under "Hidden tokens".
- **Submission:** latch-api validates and simulates; latch-relayer's gasless service submits through channel accounts with a fee-bump funder. The user pays the fee through FeeForwarder in XLM, or in USDC if they hold no XLM; Latch sponsors only a new wallet's setup transactions (deployment, setup-send-rules, setup-swap-rules), capped per wallet. Any other transaction from a wallet with neither XLM nor USDC is refused with "add XLM or USDC to pay network fees". Every wallet transaction is wrapped in `forward()`, so dApp/send/swap review must show the inner call and the maximum fee. "Send max" must leave room for the fee.
- **Horizon** stays only for linked G-address trustlines and the on-ramp pool.

### Backend targets (production / staging / feature preview)

Settings › Network picks the latch-api the background talks to (`latchApiBaseUrl` in [`api/config.ts`](apps/extension/src/background/api/config.ts)):

- **Public Network** → `PLASMO_PUBLIC_LATCH_API_URL` (mainnet; developer mode off).
- **Testnet** → `PLASMO_PUBLIC_LATCH_STAGING_API_URL` (developer mode on, `latch.developerApiTarget = 'staging'`).
- **Testnet · Feature preview** → `PLASMO_PUBLIC_LATCH_PREVIEW_API_URL`, a backend branch under test. Shown only when that var is set. Developer mode on, `latch.developerApiTarget = 'preview'`.

Each switch health-checks the target first (`/health` must report the expected network) and changes nothing if it fails. Turning developer mode off resets the target to staging. Preview and staging share the `dev` storage bucket (both testnet), so wallets registered only on one backend may answer `unknown_account` on the other.

### Context rules (Permissions) — behind `PLASMO_PUBLIC_CONTEXT_RULES_ENABLED`

Implements `latch-api/docs/context-rules-web-extension-guide.md` Phases 0, A–D. Settings › Permissions opens the `accessRules` route (rule list + per-rule Extend / Change limit / Revoke) and `grantAllowance` (allowance form → review → sign). With the flag off, Permissions still opens the old local mock.

- Background: [`background/rules/`](apps/extension/src/background/rules/) — `executeRuleChange` (build → `signAndSubmitBuiltTxInBackground` → pending record → confirm with retries), `resumeRuleConfirm`, `adminSignerFor`. Messages `RULES_LIST`, `RULE_EXECUTE_CHANGE`, `RULE_RESUME_CONFIRM`. API in [`api/contextRules.ts`](apps/extension/src/background/api/contextRules.ts).
- The extension never generates or holds session/allowance private keys; it only takes a public key (G-address or 64-hex).
- `ruleId` for a new rule comes from **confirm**, never from the create build. Unsigned create builds are cached ~4 min so a cancelled passkey retry re-signs instead of hitting `rule_change_pending`.
- Only `session` / `allowance` rules get actions; admin, backup, send, swap, multisig and unknown are read-only. Multisig wallets can't grant (proposals instead).
- Phase 0 (no flag): build-send / build-swap treat `no_usable_rule` as "run setup, rebuild"; `rules_changed` on build rebuilds once, on submit returns to review (`review_again`), never re-signs.
- **Phase F (multisig signers/threshold):** Permissions › "Signers & threshold" opens the `multisigSigners` route ([`MultisigSignersRouteViews`](apps/extension/src/ui/multisig/MultisigSignersRouteViews.tsx)). Each change is a proposal (`set_threshold` / `add_signer` / `remove_signer`) through `MULTISIG_CREATE_PROPOSAL`; co-signers approve as usual. `MULTISIG_EXECUTE_PROPOSAL` with `ruleChange` re-syncs members; legacy `members_not_updated` counts as executed with members pending. Removing a signer is blocked while it would drop below the threshold.
- **Phase E (dApp sessions):** `window.latch.requestSession({targetContract, sessionPublicKey, allowedFns, durationSeconds})` → `DAPP_REQUEST_SESSION` (connected sites only, not multisig, never the wallet itself) → `GrantSessionScreen` on the `dappApproval` route. Approve sends `DAPP_APPROVE_SESSION`; the background signs the **stored** request via `executeRuleChange(session_create)` ([`dapp/sessionGrant.ts`](apps/extension/src/background/dapp/sessionGrant.ts)) and the page gets `{ruleId, validUntilLedger, smartAccountAddress}` by polling. A grant being signed can't be rejected by a closing popup. Grants are remembered per network (`dappSessionGrants.byNetwork`) for `getSessions()` and "Session · <host>" in Permissions; revoke/extend in Permissions update them. The site pays its own fees.
- **Gasless sponsorship:** extend (`update_context_rule_valid_until`) and change limit (`set_spending_limit`) need those calls in the relayer's `SPONSORED_CALLS` (latch-api F4). Until then submit answers a generic 400 `internal_error` "failed to submit transaction" — a backend/relayer config issue, not the extension. The relayer's lifetime per-wallet cap (`SPONSOR_MAX_TX_PER_WALLET`, default 5) then answers 429 `sponsorship_limit_reached`. Fix guide: [`LATCH_BACKEND_RULE_CHANGE_SPONSORSHIP.md`](LATCH_BACKEND_RULE_CHANGE_SPONSORSHIP.md).
- Weighted threshold policies are shown read-only; latch-api has no build route for them.

## Refined UI + UX Patterns (extension surfaces)

### Onboarding flow (popup and side panel)

Onboarding and home UI live in **`apps/extension/src/ui/LatchRoot.tsx`**, mounted from **`popup/index.tsx`** and **`sidepanel/index.tsx`** with the same behavior (see [Popup vs side panel](#popup-vs-side-panel-feature-parity)).

State is stored in `chrome.storage.local` (no secrets):

- `latch.setupState`: `"new" | "onboarding_done" | "has_account"`
- `latch.accountPublicKey`: optional (public info only)

Render onboarding until `setupState === "has_account"`, then the dashboard/home UI.

### Account list identity (do not widen)

The Latch API identifies callers by an anonymous **`sid` cookie** that survives reinstalls and mints a new user when absent, so "what the API returns for this cookie" is **not** "what belongs to this user". The account list must be scoped to signers this install has actually proved. Full analysis and the backend fix: [`LATCH_BACKEND_ACCOUNT_IDENTITY.md`](LATCH_BACKEND_ACCOUNT_IDENTITY.md).

Rules to preserve:

- **`PASSKEY_AUTH_FINISH` persists only the credential that completed the ceremony.** Never replace the local account list with `data.accounts` or `GET /api/accounts`. That response is the passkeys this session has proved, which is often only the one that just signed in. Other wallets saved on this install stay in local storage.
- **Multisig sync requires a local signer.** `syncLocalMultisigAccountsFromBackend` imports a listed wallet only when a member matches a local passkey/seed (`remoteMultisigMatchesLocalSigner`); creator-only rows are skipped. With no local signer it imports nothing.
- **Empty account store clears `sid`** (fresh install or last account removed). Use `clearLatchApiSession()`.
- **`LOGOUT` is a full local wipe:** `clearLatchApiSession()` plus `clearSession()` (all networks' accounts, vaults, setup, denylist). On-chain wallets are untouched. UI confirms, then returns to onboarding.
- **Removal is local only.** `DELETE_ACCOUNT` drops the `StoredAccount` and records the address in the per-network denylist (`latch.removedAccounts.byNetwork`) so sync cannot resurrect it. It never leaves the on-chain wallet or removes a multisig signer. An explicit re-add clears the denylist entry. The UI applies the delete response accounts list immediately so View Accounts updates without waiting on a follow-up GET.

### WebAuthn / passkey (Chrome extension)

Passkeys use a **shared HTTPS-domain RP ID** so the same credential can work in the Chrome extension, a future Latch website, and associated native apps.

- **RP ID:** `PLASMO_PUBLIC_WEBAUTHN_RP_ID` (default `uselatch.app`). Hostname only — never `chrome.runtime.id`.
- **Origins:** ceremonies from the extension produce `clientDataJSON.origin = chrome-extension://<chrome.runtime.id>`. Web ceremonies use `https://uselatch.app`. The Latch API must allowlist both as `expectedOrigins` while always verifying `expectedRPID` = the domain.
- The background still sends **`chromeExtensionId`** (`chrome.runtime.id`) on WebAuthn-related API calls as an **origin hint only** — not as `rp.id`.

**Contract for the Latch API** (registration begin/finish, authentication begin/finish, and any route that verifies WebAuthn assertions):

- Always set **`rp.id` / `rpId`** = `WEBAUTHN_RP_ID` (`uselatch.app`), for both web and extension clients.
- When `chromeExtensionId` is present, include **`chrome-extension://<chromeExtensionId>`** in **`expectedOrigins`** (do **not** set `expectedRPID` to the extension id).
- Also allow `https://uselatch.app` in `expectedOrigins`.
- Prefer the finish-body `chromeExtensionId` if session storage is unreliable.

Full backend cutover guide: [`LATCH_BACKEND_DOMAIN_WEBAUTHN_RPID.md`](LATCH_BACKEND_DOMAIN_WEBAUTHN_RPID.md).

The extension merges **`chromeExtensionId`** into begin, registration finish, authentication finish, and **`submitTxWebauthn`** request bodies from [`api/webauthn.ts`](apps/extension/src/background/api/webauthn.ts) and [`api/transactions.ts`](apps/extension/src/background/api/transactions.ts). The UI asserts server-issued **`rp.id` / `rpId`** matches **`latchWebauthnRpId()`** before calling `startRegistration` / `startAuthentication` (see [`passkey.ts`](apps/extension/src/ui/webauthn/passkey.ts) → `assertBeginOptionsRpIdMatchesCanonicalDomain`). Extension manifest must include host permission `https://uselatch.app/*` so Chrome can claim that RP ID from extension pages.

### dApp external-sign review (hybrid)

dApp `signTransaction` / sign-request review uses **wallet-side XDR decode** for what the user sees (`parseTxForReview` / `assessExternalSignReview` in `@latch/stellar`). The review list must not trust `prepare-sign` `operations[]` (often empty on the Go API).

- **`prepare-sign` remains mandatory** for auth templates, digests, and signing. Confirm sends `EXECUTE_DAPP_EXTERNAL_SIGN` and the background signs the `prepared` it stored for that request, not the copy in the message — popup, side panel and `tabs/sign-request.tsx` all take that path.
- **Consistency checks** (network, active smart account `C…`, invoke contract id sets from unsigned XDR vs `prepared.txXdr`) hard-block Confirm when they disagree. Compare contract ids — not raw XDR string equality.
- **Fail closed** if Latch API / `prepare-sign` is down: no review and no “review anyway” path. Client-side simulate is out of scope.
- Popup, side panel, and `tabs/sign-request.tsx` all render the same `localReview` payload from `prepareExternalSignSession`.
- **Refuse self-calls (`self_admin_call`).** A dApp call can make the active smart account authorize a call to itself (`add_signer`, `add_context_rule`, `upgrade`, …) in a nested auth entry the host-function review never shows. `findSelfAccountCalls` ([`authTree.ts`](packages/stellar/src/authTree.ts)) flags **any** call to the account (no function-name list), any contract creation, and anything it cannot decode, in the unsigned tx, `prepared.txXdr` and every prepared auth entry. `assessExternalSignReview` blocks Confirm on it, and `executeDappExternalSignInBackground` checks again on the stored request before any signer runs. Keep that check out of the shared signers (`signBuiltTx.ts`): send, swap and rules setup legitimately authorize self-calls. The review lists the prepared auth tree (`localReview.authTree`).

### Multisig wallets (`/api/multisig` — shipped)

**Live product path** uses cookie-session **`/api/multisig/*`** (draft → join → deploy → proposals). Orchestrated in [`MultisigRouteViews.tsx`](apps/extension/src/ui/multisig/MultisigRouteViews.tsx) via `MULTISIG_*` messages and [`tryHandleMultisigMessage`](apps/extension/src/background/multisig/handlers.ts).

- Deployed multisig wallets are **`StoredAccount`** entries with **`mode: 'multisig'`**. They reuse **`GET_SMART_ACCOUNT_BALANCES`**, history, and account switching like passkey wallets.
- **Session fields on `StoredAccount`**: `multisigMemberId`, `multisigBackendAccountId`, `multisigThreshold` (required for approve/execute). Optional cosign fields (`cosignWckRefId`, etc.) may exist on disk but are **not used** by the live path.
- **Routes** (popup + side panel): `createMultisig`, `addMultisigOwners`, `multisigThreshold`, `multisigReviewDeploy`, `multisigSuccess`, `multisigDeployFailure`, `addExistingMultisig`, `joinMultisig`, `multisigWallets`, `multisigProposals`, `multisigProposalDetail`.
- **Add existing wallet**: Settings → View Accounts → Add → **Add existing MultiSig** routes to `addExistingMultisig`. **`MULTISIG_ADD_EXISTING_ACCOUNT`** proves membership in the background (backend member row matching a local signer, else a read-only on-chain read of the Default context rule in [`onchainSigners.ts`](apps/extension/src/background/multisig/onchainSigners.ts)) and **fails closed** for non-signers. UI never touches RPC.
- **Create flow**: `MULTISIG_CREATE_DRAFT` → co-owners (**Add my passkey**, paste `G…`, or invite link `?multisigJoin=` / legacy `?cosignJoin=`) → threshold → predict → **`POST /api/multisig/drafts/{id}/deploy`** → local account + `MULTISIG_LIST_ACCOUNTS` sync.
- **Join flow**: deep link or Settings → Multisig Wallets; [`MultisigJoinFlow`](apps/extension/src/ui/multisig/MultisigJoinFlow.tsx) uses **`MULTISIG_JOIN_*`**, then pending invite + sync so members get `smartAccountAddress` + `multisigMemberId`.
- **Send**: when the active account is multisig, Send creates a backend proposal via `createMultisigSendProposalWithSetup` (`MULTISIG_CREATE_PROPOSAL`). **Swap is disabled** for multisig accounts.
- **Proposals**: list/detail; approve via [`multisigApprove.ts`](apps/extension/src/ui/lib/multisigApprove.ts); execute via **`MULTISIG_EXECUTE_PROPOSAL`** when threshold met.
- **Side panel WebAuthn**: use **passkey-bridge** for join and proposal approve. Routes that trigger WebAuthn must stay mounted — see `routeKeepsUiMountedForWebauthn` in [`routing/routes.ts`](apps/extension/src/ui/routing/routes.ts) (`addMultisigOwners`, `joinMultisig`, `multisigProposalDetail`).

**Cosign / `/v1/cosign` — superseded / not shipped.** Source under `background/cosign/*`, `ui/lib/cosign*`, and `CosignRouteViews` remains on disk but is **unwired** from `background/index.ts` and `LatchRoot`. Do not route new product work through cosign; see [`LATCH_BACKEND_COSIGN_EXTENSION.md`](LATCH_BACKEND_COSIGN_EXTENSION.md).

## Styling: TailwindCSS (extension-friendly)

We standardize on **TailwindCSS** for extension UI (popup, side panel, and other extension pages) because it:

- compiles to static CSS at build time (MV3/CSP friendly)
- accelerates design-heavy UI iteration

Guidelines:

- Tailwind config lives at `apps/extension/tailwind.config.ts`
- PostCSS config lives at `apps/extension/postcss.config.js`
- Global Tailwind entry CSS at `apps/extension/src/style.css` (imported from `apps/extension/src/ui/LatchRoot.tsx`, shared by popup and side panel entrypoints)
- Ensure Tailwind `content` includes `./src/**/*.{ts,tsx}` so unused classes purge correctly.

### Fonts: SF Pro Display + Subjectivity

The redesign uses **SF Pro Display** for UI text and **Subjectivity Bold** for the home balance figure (`font-subjectivity`).

- Tailwind default sans stack (`fontFamily.sans` in `apps/extension/tailwind.config.ts`) starts with `"SF Pro Display"`, then `-apple-system` (SF Pro on macOS/iOS). SF Pro Display files are not bundled yet.
- Subjectivity (OFL): `apps/extension/assets/fonts/Subjectivity/`; only `Subjectivity-Bold.woff2` is loaded.
- Legacy **SF Pro Rounded** files stay in `apps/extension/assets/fonts/` (weights 400–900) and their `@font-face` rules remain, but nothing uses them by default.
- `@font-face` declarations: `apps/extension/src/fonts.css` (imported from `apps/extension/src/style.css`)
- Tailwind reads its config once when `pnpm dev` starts: restart dev after editing `tailwind.config.ts`, or new theme utilities (e.g. a font family) are silently missing from the build.
- Use existing Tailwind weight utilities (`font-medium`, `font-semibold`, `font-bold`, `font-extrabold`, etc.); keep `font-mono` for addresses/keys
- SF Pro is Apple-licensed; shipping these files is an explicit product choice

### Theme system (light/dark)

Default theme is **dark**. We use lightweight CSS variables (to keep Tailwind classes stable):

- Tokens live in `apps/extension/src/style.css` as `--latch-*`
- Light mode is enabled by toggling `document.documentElement.classList.toggle("theme-light", true)`
- Persist user preference in `chrome.storage.local`:
  - `latch.theme`: `"dark" | "light"`

Design tokens (current):

- Dark bg: `#1F1F1F`
- Primary: `#FFAD00`
- Dark surface: `#090909`
- Dark border: `#2B2A29` (secondary button + card borders)
- Light bg: `#F5F4F4`
- Light surface: `#FFFFFB`

### Asset paths (keep stable)

Prefer shipping reusable SVG/PNG assets under `apps/extension/assets/` and referencing them by relative URL from UI code:

- Logo: `apps/extension/assets/brand/latch-logo.svg`
- Icons: `apps/extension/assets/icons/*.svg` (e.g. `biometrics.svg`)
- Avatars: `apps/extension/assets/avatars/*.png` (e.g. `success.png`)

Avoid inlining large SVG blobs in TSX; prefer `<img src=\"../../assets/...\">` to keep code/token usage small and consistent across repos.

### Loading screen (`LoadingScreen`)

Blocking loads use [`LoadingScreen`](apps/extension/src/ui/components/LoadingScreen.tsx) (Figma 1775:27674): the animated `LatchLoader` over a dimmed, blurred `#020202` backdrop. Its keyframes are the `.latch-loader-*` rules in `src/style.css` (hot-reloads; the Tailwind config does not). Use `placement="contained"` only inside a positioned card or the `LatchRoot` overlay slots. The old ring loader (`LatchLoadingMark`, `LatchLoadingOverlay`, `FullScreenLoaderOverlay`) is archived under `ui/components/archived/` (on disk, unmounted); its `.latch-loading-ring` style remains in `src/style.css`.

### Main bottom navigation (`MainBottomNav`) — archived

The redesigned screens have no bottom nav. `MainBottomNav` is archived at `apps/extension/src/ui/screens/home/components/archived/MainBottomNav.tsx` (on disk, unmounted); its `.latch-nav-*` styles remain in `src/style.css`. Swap, History and Explore are reached from Home. Do not remount it unless a design brings it back.

### Popup polish checklist

- If you see unthemed “white space” during scroll/overscroll, ensure `html, body { background: rgb(var(--latch-bg)); overscroll-behavior: none; }` in `apps/extension/src/style.css`.

### Animations (CSS-only)

Use Tailwind keyframes in `apps/extension/tailwind.config.ts` (no new deps) and apply via `animate-*` classes.

### Content-script UI styling (future)

If/when we render UI inside arbitrary websites:

- Prefer style isolation (Shadow DOM / Plasmo CSUI patterns) to avoid CSS collisions.
- Bundle Tailwind CSS with the injected UI rather than relying on host page styles.

## Commands

```bash
pnpm setup       # install all deps
pnpm dev         # start extension in watch mode
pnpm build       # production build
pnpm lint        # lint all packages
pnpm test        # run all tests
pnpm format      # prettier across repo
```

### Screen tests

For a lightweight UI smoke test (props-only, no LatchRoot):

1. Put `// @vitest-environment jsdom` at the top of the `*.test.tsx` file (default Vitest env stays `node`).
2. Render a screen that already takes props — see [`HistoryScreen.test.tsx`](apps/extension/src/ui/screens/history/HistoryScreen.test.tsx).
3. Pass data in; do not fetch, sign, or mount `LatchRoot`.
4. Run `pnpm --filter @latch/extension test`.

## What NOT to do

- Do not add MetaMask-style middleware stacks — not needed for Stellar
- Do not sign transactions in the popup or content script
- Do not store raw private keys in chrome.storage — vault must be encrypted
- Do not add Redux — use context or Zustand at the right scope
- Do not run `cp apps/extension/.env.example apps/extension/.env` (or equivalent) when a local `.env` already exists — update `.env` by hand instead
