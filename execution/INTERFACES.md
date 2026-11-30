# Flow preview implementation contracts

Target: `public/fresnica-flow-preview-20261130/`. Only this new directory is editable by module workers. Root owns shared modules, HTML load order, version integration and publishing. Follow the audited flow/copy document; V3 defines visual reuse, not business order. Use controlled fixtures only.

## Shared modules (root)

Load `mobile-flow-i18n.js`, `mobile-preview-state.js`, `mobile-flow-core.js` before page modules. Shared style is `mobile-flow-core.css`. The integrated HTML hosts and `qa-root.mjs` validate this load order.

- `FresnicaI18n.t(key, vars = {})`: exact native dictionary lookup, English fallback. `locale()` gives `en`, `zh`, or `zh-TW`; `chosenLocale()` retains the user's selected locale across all 59 native choices. Other locales explicitly use the English fallback. `tx(en, zh, zhTW?)` is reserved for faithful translations of native hardcoded strings. Do not globally replace recovery terminology.
- `FresnicaFlow.t`, `.locale`, `.tx` alias I18n. `.esc(value)` HTML-escapes. `.go(file, params={})` stays in this version and carries locale/theme/scenario when needed. `.home()` goes to Home. `.scenario()` reads `scenario`, then `preview`, otherwise stored scenario.
- `FresnicaFlow.context()` returns `{account, accountId, networkId, revision}`; `.contextKey()` is the stable account/network/session key for invalidating stale operations.
- `FresnicaFlow.requestPassphrase({title,description,onConfirm,onCancel,contextKey})` (alias `.authorize`) opens an independent passphrase sheet and returns `{close()}`. `onConfirm()` is invoked only while context is current; its Promise is awaited and false/throw keeps the retryable error state. Optional labels, busy text and `failureMessage` preserve the caller's native copy. `onCancel(reason)` receives `cancelled` or `expired`. No passphrase is persisted or passed onward. Scenario `wrong-passphrase` shows a retryable error and clears the input; `expired` invalidates. Default fixture accepts a nonempty sample passphrase. Callers clear operation drafts when context expires.
- `FresnicaFlow.notify(message)` shows an accessible transient notice; `.copy(text)` returns a Promise<boolean>.

## Shared store

`FresnicaPreviewState` retains `accounts()`, `saveAccounts(items)`, `activeAccount()`, `setActiveAccount(id)`, `connections()`, `saveConnection(entry)`, `disconnect(origin)` and adds:

- Account fields retained: `{id,name,address,type,identityKind,networkId,hidden,recoveryKind,backupStatus,canSign,active,...}`. Empty names and an explicitly empty list are valid. No fallback resurrects a deleted last account. `activeAccount()` can return null. Names are displayed with native fallback labels by views.
- Classic identity is projected onto the current network, matching the audited native repository. Saving projected accounts preserves their source provenance. Selecting an account never silently switches networks. Wallet balances, activation and history remain partitioned by account and network. First-use/empty-network scenarios have separate fixture partitions and do not erase normal demo accounts.
- `contacts()/saveContacts(items)`; contacts are shared across the two fixture networks.
- `settings()/saveSettings(patch)`, `security()/saveSecurity(patch)`, `session()/saveSession(patch)` use merging patches. Session has `locked`, `networkConfirmed`, `pendingAccountId`, `returnTo`, `revision`.
- `network()` returns `mainnet` or `testnet`; `setNetwork(id)` updates context.
- `get(key,fallback)` / `set(key,value)` for non-sensitive module metadata; storage automatically uses `fresnica-flow-20261130:`. Never pass passphrases, private keys or recovery input.
- `recent()/saveRecent(items)`, `permissions()/savePermissions(items)`, `trackedAssets()/saveTrackedAssets(items)` are shared fixture records for dApps / contract assets.
- Event `fresnica-flow-20261130:state`, detail `{type}`. Re-render or invalidate according to type. Locale/theme use `fresnica-flow-20261130:language-change` / `fresnica-flow-20261130:theme-change`.
- Language storage `fresnica-flow-20261130:language` is raw string; settings key `fresnica-flow-20261130:settings` is JSON. The gallery and page settings use the same store. Existing query parameters are updated after preference changes so navigation does not restore a stale language or theme.

## Ownership and navigation

A owns accounts/security/contacts/session, Settings Home, the page index and responsive review workbench. C owns dApps, connected-apps, settings-detail/network and deployment composition modules. B owns wallet/Home/asset/send/swap/markets/activity modules. Root owns Receive/Request, Actions, shared modules, integrated host load order and publishing.

First onboarding: `mobile-settings-detail.html?view=add-account&context=first`. First-network route: `mobile-settings-detail.html?view=network&context=first`; C may render its network sheet there. Account Send: `mobile-send.html?account=ID&from=account-detail`; Manage assets: `mobile-manage-assets.html?account=ID&from=account-detail`.

A exposes `FresnicaContacts.openPicker/openScanner/openEditor` with `{close()}` and selected `{address,memoType,memo}`. B exposes `FresnicaWallet.assets()/capabilities()` for Receive/Request and Actions. C exposes `FresnicaNetworkSheet.open({source,onChanged,onClose})`.

Page workers may remove obsolete secondary/generic scripts from their owned HTML when replacing the full flow. Avoid competing click handlers. Root owns final load-order integration. Keep all changes on this branch; no remote push or deployment by workers.

Each worker must produce `execution/coverage-A.json`, `coverage-B.json`, or `coverage-C.json` with per-ID route, states, actions, tested evidence and honest completion status, plus any native hardcoded-copy translations. Do not mark placeholders complete.
