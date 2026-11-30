from pathlib import Path
import json,datetime
native=json.loads(Path('/workspace/scratch/684f3a09c283/research/dapps_settings.json').read_text())
route={
'DS02':'mobile-dapps.html','DS03':'mobile-dapps.html?tab=recent','DS04':'mobile-dapps.html?scannedUrl=https%3A%2F%2Fpublic.example',
'DS05':'mobile-dapp-browser.html?url=https%3A%2F%2Forbit.example%2Fswap','DS06':'mobile-dapp-browser.html?catalog=orbit',
'DS07':'mobile-dapp-browser.html?catalog=orbit','DS08':'mobile-dapp-browser.html?request=connect','DS09':'mobile-dapp-browser.html?request=transaction',
'DS10':'mobile-dapp-browser.html?request=message','DS11':'mobile-dapp-browser.html?request=authorization','DS12':'mobile-dapp-browser.html?request=transaction',
'DS13':'mobile-dapp-browser.html?request=track','DS14':'mobile-dapp-browser.html?request=notification&platform=android',
'DS17':'mobile-settings-detail.html?view=general','DS18':'mobile-settings-detail.html?view=appearance','DS19':'mobile-settings-detail.html?view=language',
'DS20':'mobile-settings-detail.html?view=advanced','DS21':'mobile-settings-detail.html?view=advanced','DS22':'mobile-settings-detail.html?view=network',
'DS23':'mobile-demo-1-1.html','DS24':'mobile-network-nodes.html','DS25':'mobile-settings-detail.html?view=privacy','DS26':'mobile-settings-detail.html?view=privacy',
'DS27':'mobile-settings-detail.html?view=logs','DS28':'mobile-settings-detail.html?view=terms','DS29':'mobile-settings-detail.html?view=support','DS30':'mobile-settings-detail.html?view=about'}
states={
'DS02':['ready','catalog-loading','catalog-offline','catalog-unavailable','catalog-error','catalog-cached','catalog-stale','catalog-empty','search-no-match','category'],
'DS03':['empty','network-scoped-list','single-delete','clear-confirmation','recent-load-failed','recent-save-failed','retry'],
'DS04':['input','invalid-public-URL','website-review','browser-unavailable','external-open-failed','cancel','device-browser','in-app-browser','scannedUrl-review'],
'DS05':['website','history-back-forward','reload','browser-unavailable','android-unavailable','context-invalidated','background-invalidated'],
'DS06':['connected-read','disconnected','classic-account-selection','account-switch-failed','network-sheet','permission-revoke-failed','share-failed','disconnect'],
'DS07':['ready','details-loading','details-unavailable','details-error','details-cached','details-url-changed','refresh'],
'DS08':['allow-once','allow-always','cancel','permission-save-failed','context-expired'],
'DS09':['payment','create-account','path-payment','trustline','contract-transfer','collateral','memo-required','memo-unchecked','memo-changed','trustline-uncertain','signing-failed','dapp-expired'],
'DS10':['quoted-message','signing-failed','dapp-expired','signed-to-website','rejected'],
'DS11':['contract-method-nonce-expiry-hash','contract-unsupported','dapp-expired','signing-failed','signed-to-website'],
'DS12':['separate-passphrase','empty','wrong-passphrase','busy','back-to-review','signing-failed-retry','context-expired','memo-revision-invalidated'],
'DS13':['review','busy','contract-error','track-timeout','cancel','tracked','already-tracked'],
'DS14':['Android','iOS-absent','notification-unavailable','notification-expired','cancel','displayed'],
'DS17':['save','preferences-save-failed','preferences-unavailable','quote-unavailable','Chinese-FEX-preference'],
'DS18':['light','dark','system','saved-image-palette','image-unavailable','image-error','image-busy','cancel-on-blur','preferences-save-failed'],
'DS19':['59-locales','en','zh','zh-TW','English-fallback','selected-locale-retained'],
'DS20':['developer-off','developer-on','network-readonly','release-version-unavailable','session-id'],
'DS21':['enable-confirmation','protected-signer-required','separate-authentication','disable-confirmation','verify-mainnet','node-unavailable','context-changed','cancel'],
'DS22':['managed','network-readonly','first-network','retained-testnet','network-checking','network-cooldown','network-wrong-network','network-paused','network-closed','healthy','retry'],
'DS23':['mainnet','developer-testnet','expanded-nodes','add-node','added-use-now','switch-network','use-same-network-node','cancel'],
'DS24':['add','select','remove','busy','invalid-endpoint','duplicate-node','node-limit','built-in-protected','node-wrong-network','node-unavailable','pending-backup','pending-submission','same-network-recovery'],
'DS25':['independent-token-images','independent-avatars','independent-dapp-logos','privacy-unavailable','privacy-save-failed','dapp-logos-unavailable','cache-reset'],
'DS26':['new-consent','old-version-consent','accept-v2','keep-off','reenable-no-repeat'],
'DS27':['developer-gate','redacted-memory-events','refresh','download','clear-immediate','logs-read-failed','logs-export-failed','logs-clear-failed','blur-clears-view'],
'DS28':['pending-approval','terms-invalid','explicit-supplied-document-only','no-acceptance-action'],
'DS29':['official-support-link','external-open-failed-fallback'],
'DS30':['project','tagline','current-network']}
common=['public/fresnica-flow-preview-20261130/mobile-c-ui.js','public/fresnica-flow-preview-20261130/mobile-c-ui.css']
entries=[]
for p in native['pages']:
 id=p['id']
 if id not in route:continue
 i=int(id[2:]);files=common.copy()
 if i<=4:files+=['public/fresnica-flow-preview-20261130/mobile-dapps-features.js','public/fresnica-flow-preview-20261130/mobile-dapps-features.css','public/fresnica-flow-preview-20261130/mobile-dapps.html']
 elif i<=14:files+=['public/fresnica-flow-preview-20261130/mobile-dapp-browser.js','public/fresnica-flow-preview-20261130/mobile-dapp-browser.css','public/fresnica-flow-preview-20261130/mobile-dapp-browser.html']
 elif 21<=i<=24:files+=['public/fresnica-flow-preview-20261130/mobile-settings-network.js','public/fresnica-flow-preview-20261130/mobile-settings-network.css']
 else:files+=['public/fresnica-flow-preview-20261130/mobile-settings-detail.js','public/fresnica-flow-preview-20261130/mobile-settings-detail.css']
 diff=[]
 if id=='DS22':diff=['Corrects legacy networkManage.initialChoice copy: Mainnet custom nodes do not require Developer Mode; Testnet custom nodes do. Native source behavior prevails.']
 if id in ['DS09','DS10','DS11','DS12','DS13','DS14','DS22','DS23','DS24']:diff+=['Controlled browser fixture only; native signatures, RPC, submissions, platform notifications and network probes are represented as UI state transitions.']
 if id=='DS28':diff+=['No approved terms body is fabricated. The default remains pending approval; ready requires an explicitly supplied structured termsDocument fixture.']
 entries.append({'audit_id':id,'title':p['title'],'owner':'C','surface':route[id].split('?')[0],'route':route[id],'entry':p['entry'],'states':states[id],'copy_keys':p['important_keys'],'document_difference':diff,'primary_action':p['flow'],'back_target':'mobile-dapps.html' if i<=14 else 'mobile-settings-detail.html?view=general' if id in ['DS18','DS19'] else 'mobile-settings-detail.html?view=advanced' if id in ['DS22','DS27'] else 'mobile-settings.html','completion_target':'caller / current website' if i<=14 else 'saved setting / original caller','status':'implemented_controlled_fixture','visual_qa':'pending root browser verification','evidence':files+['execution/verification-C.json'],'native_evidence':p['files']})
Path('execution/coverage-C.json').write_text(json.dumps(entries,ensure_ascii=False,indent=2)+'\n')
print('coverage entries',len(entries))
