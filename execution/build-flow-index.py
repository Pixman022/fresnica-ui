import json,re
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
repo=Path(__file__).resolve().parents[1]
workspace=repo.parents[1]
base=repo/'public/fresnica-flow-preview-20261130'
mapping=json.loads((workspace/'planning/execution_mapping.json').read_text())
coverage={}
for name in ['coverage-B.json','coverage-C.json','coverage-C-extra.json','coverage-A.json','coverage-A-extra.json','coverage-root.json']:
 path=repo/'execution'/name
 if path.exists():
  for item in json.loads(path.read_text()):coverage[item.get('audit_id',item.get('id'))]=item
english={}
for line in '''RT01|Startup loading and errors
RT02|No visible accounts on this network
AS01|First-use method selection
AS02|Create your first wallet
AS03|Import a recovery phrase for first use
AS04|Import a Stellar secret for first use
AS05|Add a watch-only account for first use
AS06|Back up a new recovery phrase
AS07|Verify three word positions
AS08|Resume a pending backup
AS09|Lock and unlock the app
AS10|Switch accounts
AS11|Account list
AS12|Account details and local management
AS13|Edit an account label
AS14|Delete a local account record
AS15|Choose how to add an account
AS16|Create an additional account
AS17|Back up an additional account
AS18|Import a recovery phrase
AS19|Import a Stellar secret
AS20|Derive from an existing recovery source
AS21|Add a watch-only account
AS22|Security settings
AS23|Allow screenshot capture confirmation
AS24|Reveal and copy recovery material
AS25|Change the App Passphrase
W01|Wallet Home
W02|Inactive account
W03|Choose an asset category
W04|XLM balance and reserve details
W05|Issued asset details
W06|Choose an asset
W07|Add an asset from the catalog
W08|Add an asset manually
W09|Manage assets
W10|Set a trustline limit
W11|Review a trustline change
W12|Trustline change result
W13|Claimable balances
W14|Claimable balance details
W15|Review a claim
W16|Claim result
W17|SDEX order list
W18|Create, edit or cancel an SDEX order
W19|Liquidity pool positions
W20|Pool details and withdrawal
W21|Review an order or pool transaction
W22|Order or pool transaction result
W23|Track contract assets
W24|Send amount and asset
W25|Recipient and Memo
W26|Choose a recipient
W27|Scan a recipient
W28|Payment summary
W29|Authorize a payment
W30|Payment result
W31|Receive address and QR code
W32|Create a payment request link
W33|Paste and parse a payment request
W34|Scan QR or import an image
W35|Review an external payment link
W36|Choose a Swap source asset
W37|Swap amount and quote
W38|Slippage and route settings
W39|Review a Swap
W40|Authorize a Swap
W41|Swap result
W42|Swap history and submission status
W43|Activity list
W44|Activity filters
W45|Operation details
W46|Address book
W47|Add or edit a contact
W48|Delete a contact
W49|Scan a contact QR code
W50|Participant account menu
DS01|Actions sheet
DS02|dApp catalog
DS03|Recent dApps and clear confirmation
DS04|Custom website and website review
DS05|In-app dApp browser
DS06|Website connection and account menu
DS07|Public dApp details
DS08|Website account connection request
DS09|Review a dApp transaction
DS10|Review a message signature
DS11|Review contract authorization
DS12|Authorize a dApp signature
DS13|Confirm tracking a contract token
DS14|Confirm a one-time notification
DS15|Connected dApps
DS16|Settings Home
DS17|General settings
DS18|Appearance and theme
DS19|Language selection
DS20|Advanced settings
DS21|Developer Mode confirmation
DS22|Network settings and node status
DS23|Switch network or node
DS24|Add, select or remove a node
DS25|Privacy settings
DS26|External account avatar consent
DS27|Session logs
DS28|Terms and conditions
DS29|Support and opening failure
DS30|About Fresnica'''.splitlines():
 key,value=line.split('|',1);english[key]=value
entries={}
for line in '''RT01|Cold start. Try loading, error, locked, pending backup or the complete first-use flow.
RT02|An isolated empty-network sample opens Settings first; Home and Activity have explicit empty states.
AS01|First use → create, recovery phrase, Stellar secret, or watch-only account.
AS02|Optional label → new App Passphrase and confirmation → 12-word backup.
AS03|Enter the sample phrase and a new App Passphrase. First use has no advanced import fields.
AS04|Enter the controlled secret marker and a new App Passphrase; completion returns to Home.
AS05|Enter a public G/C address. No App Passphrase or recovery phrase is required.
AS06|The backup state after creation. Start verification or test leaving and resuming the flow.
AS07|Enter the three requested words. Show phrase clears answers and returns to the full phrase.
AS08|Enter a fresh App Passphrase to resume the same protected backup.
AS09|App Passphrase stays available; biometrics appear only when the sample device and preference allow it.
AS10|Home → tap the current account name to open the account picker.
AS11|Settings → Accounts. Copy an address or open an account.
AS12|Account details → Send, Manage assets, recovery material and local account actions.
AS13|Account details → Edit label. The label may be empty.
AS14|Account details → Delete from this device → confirm or keep the record.
AS15|Settings → Accounts → Add account. HD derivation requires a suitable recovery source.
AS16|Enter an optional label and current App Passphrase, or set a new one when no protected signer exists.
AS17|Additional account backup → three-word verification → return to Home or Accounts.
AS18|Import with optional mnemonic passphrase, index and language; complete without a new backup step.
AS19|Import the controlled secret marker; authenticate with the current App Passphrase when applicable.
AS20|Choose a recovery source and index. The HD path updates with the index.
AS21|Add a public G/C address without a passphrase. The current account is not explicitly switched.
AS22|Edit biometric unlock and timeout preferences; sensitive changes still use a fresh App Passphrase.
AS23|With Developer Mode enabled on Android, disable screenshot protection to open the warning.
AS24|Authenticate to reveal sample recovery material. Hide, signer changes and expiry clear it.
AS25|Current → new → confirm. Successful completion returns to locked Settings.
W01|Home → account, Send, Swap, Receive, asset category, Orders and Add asset.
W02|Home shows the inactive account state. Testnet exposes the controlled Friendbot action.
W03|Home → tap the asset category heading, then choose a category.
W04|Open XLM details; inspect balance, liabilities, reserve and spendable amounts.
W05|Open an issued asset; inspect identity, balance, trustline and available actions.
W06|Send or Swap → tap the asset selector.
W07|Home → Add asset → browse or search the catalog.
W08|Home → Add asset → manual entry by asset code and issuer or public URL.
W09|Account details → Manage assets. Trustline actions stay in this host.
W10|Manage assets → choose a trustline → set the new limit.
W11|Add, remove or change a trustline → Review → authorize when available.
W12|Complete the trustline review and authorization to reach the controlled result.
W13|Home → asset category → Claimable balances.
W14|Claimable balances → select a balance to inspect claimants and conditions.
W15|Eligible claimable balance → Claim → Review.
W16|Complete claim review and authorization; inspect the controlled result and status.
W17|Home → Orders. Inspect, refresh or start a new order.
W18|Orders → New, Edit or Cancel. Review follows the relevant configuration.
W19|Home → asset category → Liquidity pools.
W20|Choose a liquidity pool position → inspect details and configure withdrawal.
W21|Configure an order or pool withdrawal, then open its transaction review.
W22|Review → authorize → controlled order or pool result.
W23|Home → asset category → Contract assets. Add, refresh or stop tracking a token.
W24|Send → select an asset and enter an amount.
W25|Send → recipient address and Memo; continue to the payment summary.
W26|Send → choose a contact or a wallet account. Contact Memo fields travel with the selection.
W27|Send → Scan. A controlled QR result fills address and Memo while retaining the amount.
W28|Complete amount, asset, recipient and Memo → review the payment summary.
W29|Payment summary → fresh App Passphrase → authorize the controlled operation.
W30|Complete payment review and authorization to inspect the simulated result.
W31|Home → Receive. Copy or inspect the public account address and QR code.
W32|Receive → Create request link. Edit the public asset, amount, Memo and message.
W33|Request → Paste request. Inspect parse results before applying supported fields.
W34|Request or Actions → Scan. Camera and image import use controlled samples.
W35|Review a supported external payment link before continuing to Send.
W36|Actions → Swap → choose an asset with spendable balance.
W37|Swap → Pay/Receive assets and amount → inspect the quote.
W38|Swap → settings → slippage and route options.
W39|An available quote → review amounts, minimum received, route and fees.
W40|Swap review → fresh App Passphrase → authorization.
W41|Complete Swap review and authorization to reach its controlled result.
W42|Swap → history. Inspect an operation or refresh its submission status.
W43|Activity → search, refresh, load older records or open an operation.
W44|Activity → category, asset, amount and hidden-activity controls.
W45|Activity → an operation. Scenario entries use explicit operation fixtures.
W46|Settings → Address book. Search names, addresses and Memo types.
W47|Address book → Add contact, or select an existing contact to edit directly.
W48|Contact editor → Delete → Keep or Delete in the inline confirmation.
W49|Contact editor → Scan. Success preserves the name draft and fills public address/Memo.
W50|Operation details → participant account → copy, share or contact actions.
DS01|Any main tab → central Actions button. The sheet preserves the current account context.
DS02|dApps → browse the catalog, search or choose a category.
DS03|dApps → Recent → remove one record or confirm clearing the network-scoped list.
DS04|dApps → enter a custom URL, or review the supplied scanned website.
DS05|Browse the controlled website; test history, reload and context invalidation.
DS06|dApp browser → connection menu → account, network, share or disconnect.
DS07|dApp browser → website details → inspect and refresh public information.
DS08|A website requests account access. Allow once, allow always or cancel.
DS09|Allow a connection if requested, then inspect the transaction before signing.
DS10|Allow a connection if requested, then review the quoted message to sign.
DS11|Allow a connection if requested, then review contract authorization details.
DS12|Review the dApp request first, then open its separate App Passphrase prompt.
DS13|A website asks to track a contract token. Confirm, cancel or inspect an already tracked token.
DS14|Android-only request for a single system notification; no actual OS notification is sent.
DS15|Settings → Connected dApps → revoke a specific website/account/network grant.
DS16|Settings root → native menu groups, account count and conditional Lock now.
DS17|Settings → General → edit and save application preferences.
DS18|General → Appearance → Light, Dark, System or the controlled image palette option.
DS19|General → Language. English, Simplified Chinese and Traditional Chinese contain full native copy.
DS20|Settings → Advanced → Developer Mode, network details and session information.
DS21|Advanced → change Developer Mode → warning, fresh authorization and confirmation.
DS22|Settings → Network, or first-use network selection. Inspect managed nodes and status.
DS23|Home → tap the network name to open the shared network/node sheet.
DS24|Network settings → nodes → add, select or remove a custom endpoint.
DS25|Settings → Privacy. Token images, account avatars and dApp logos are independent choices.
DS26|Privacy → enable external account avatars → review the consent prompt.
DS27|Advanced → Session logs. Developer Mode is required; refresh, download or clear local logs.
DS28|Settings → Terms. The current document state does not invent an acceptance action.
DS29|Settings → Support. The fallback page handles an unavailable external website.
DS30|Settings → About. Project, wallet tagline and current network.'''.splitlines():
 key,value=line.split('|',1);entries[key]=value

rows=[];bad=[]
def validate_route(route,aid):
 if not isinstance(route,str) or not route:return False
 p=urlsplit(route)
 good=not p.scheme and not p.netloc and '/' not in p.path.strip('./') and (base/p.path.removeprefix('./')).is_file()
 if not good:bad.append({'id':aid,'route':route})
 return good

def group_for(aid):
 if aid.startswith('RT'):return 'start'
 n=int(re.search(r'\d+',aid)[0])
 if aid.startswith('AS'):return 'start' if n<=9 else 'accounts'
 if aid.startswith('DS'):return 'dapps' if n<=15 else 'settings'
 if n<=23:return 'assets'
 if n<=35:return 'send'
 if n<=45 or n==50:return 'swap'
 return 'contacts'

def stringify(value):return '; '.join(str(v) for v in value) if isinstance(value,list) else str(value or '')

def english_label(label,route):
 if route.endswith('&review=empty'):return 'Empty list'
 if route.endswith('&review=connected'):return 'Connected apps'
 if label=='待备份优先进入恢复备份':return 'Pending backup opens recovery first'
 if not re.search(r'[\u3400-\u9fff]',label):return label
 values=parse_qs(urlsplit(route).query)
 for key in ['scenario','tx','kind','type','category','view','panel','request','platform','tab']:
  if key in values:
   return values[key][0].replace('-',' ').replace('_',' ').capitalize()
 return 'Scenario'

for item in mapping:
 aid=item['id']
 if aid in ['AS26','W51']:continue
 actual=coverage.get(aid,{})
 route=actual.get('route')
 if route and not validate_route(route,aid):route=None
 examples=[];seen=set()
 for example in actual.get('examples',[])+actual.get('state_routes',[]):
  if not isinstance(example,dict):continue
  url=example.get('route');label=stringify(example.get('label','Scenario'))
  if url in seen or not validate_route(url,aid):continue
  seen.add(url);examples.append({'label':label,'labelEn':example.get('labelEn') or english_label(label,url),'route':url})
 kind='sheet' if re.search('弹层|确认|菜单|选择器|对话',item.get('kind','')) else 'page' if re.search('页面|主屏|独立屏|列表页',item.get('kind','')) else 'state'
 entry=stringify(actual.get('entry_action') or actual.get('entry') or item.get('entry'))
 prerequisite='; '.join(dict.fromkeys(filter(None, [stringify(actual.get('prerequisites'))]+[stringify(e.get('prerequisites') or e.get('precondition')) for e in actual.get('examples',[]) if isinstance(e,dict)])))
 prerequisite_en='Some dApp requests first require account connection. Allow once to continue to the requested review.' if aid in ['DS09','DS10','DS11','DS12','DS13','DS14'] else 'Enable Developer Mode in Advanced settings to inspect this page.' if aid=='DS27' else 'The pending-backup scenario opens recovery first through SessionGate, before the node page.' if aid=='DS24' else ''
 rows.append({'id':aid,'group':group_for(aid),'title':actual['title'] if aid=='AS11' else item['title'],'titleEn':english[aid],'entry':entry,'entryEn':entries[aid],'kind':kind,'route':route,'examples':examples,'prerequisite':prerequisite,'prerequisiteEn':prerequisite_en})
assert len(rows)==107,len(rows)
assert not bad,bad
script=base/'mobile-flow-index.js'
s=script.read_text();block='/* COVERAGE_DATA_START */\n    const records = '+json.dumps(rows,ensure_ascii=False,separators=(',',':'))+';\n    /* COVERAGE_DATA_END */'
s=re.sub(r'/\* COVERAGE_DATA_START \*/[\s\S]*?/\* COVERAGE_DATA_END \*/',lambda _:block,s)
script.write_text(s)
review=base/'mobile-responsive-review.js'
if review.exists():
 review_rows=[{k:r[k] for k in ['id','title','titleEn','entry','entryEn','route']} for r in rows if r['route']]
 r=review.read_text();block='/* REVIEW_DATA_START */\n    const entries = '+json.dumps(review_rows,ensure_ascii=False,separators=(',',':'))+';\n    /* REVIEW_DATA_END */'
 r=re.sub(r'/\* REVIEW_DATA_START \*/[\s\S]*?/\* REVIEW_DATA_END \*/',lambda _:block,r)
 review.write_text(r)
report={'applicable_entries':len(rows),'linked_entries':sum(bool(r['route']) for r in rows),'groups':{g:sum(r['group']==g for r in rows) for g in sorted({r['group'] for r in rows})},'explicit_scenario_links':sum(len(r['examples']) for r in rows),'missing_routes':[r['id'] for r in rows if not r['route']],'invalid_routes':bad,'excluded':[{'id':'AS26','reason':'WalletReady未接入原生业务导航'},{'id':'W51','reason':'旧版完整资产详情未接入原生业务导航'}],'sources':list(coverage),'method':'Only explicit coverage route/examples/state_routes; states are not converted into query strings.'}
(repo/'execution/flow-index-validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print({k:v for k,v in report.items() if k not in ['sources','excluded']})
