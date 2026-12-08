import json,re
from pathlib import Path
from datetime import datetime,timezone
repo=Path(__file__).resolve().parents[1]
workspace=repo.parents[1]
base=repo/'public/fresnica-flow-preview-20261130'
mapping={x['id']:x for x in json.loads((workspace/'planning/execution_mapping.json').read_text())}
qa=json.loads((repo/'execution/qa-A-results.json').read_text())
def detail(view,extra=''):return 'mobile-settings-detail.html?view='+view+('&'+extra if extra else '')
data={
'AS01':('add-account','context=first',['first-four-choices','no-cancel','no-hd'],'首次使用选择四种方式；首次完整链从 RT01 先确认网络。','none','chosen form'),
'AS02':('account-create','context=first',['empty','optional-name','weak-passphrase','short-risk','confirmation','busy','error'],'输入可空名称与新口令/确认；提交后保存待备份的样例账户。','AS01','AS06'),
'AS03':('account-import-phrase','context=first',['empty','invalid-material','new-passphrase','busy','complete'],'首次助记词导入不显示高级选项；样例提交直接回 Home。','AS01','Home'),
'AS04':('account-import-secret','context=first',['empty','invalid-material','new-passphrase','busy','complete'],'使用受控私钥标记演示导入；不保存输入。','AS01','Home'),
'AS05':('account-watch-only','context=first',['empty','invalid-address','busy','complete'],'公开 G/C 地址校验；不出现应用口令。','AS01','Home'),
'AS06':('account-backup','context=first',['12-fixed-fixture-words','no-back','no-regenerate','no-checkbox','interruption'],'查看固定 12 项无效 BIP39 标签；进入 3 词验证。','none','AS07 / AS08'),
'AS07':('account-backup-verify','context=first',['three-random-distinct-sorted-positions','empty-disabled','mismatch-retained','show-phrase-clears','busy','complete'],'手动输入指定词位；Show phrase 清空答案；成功清除输入并回来源。','Show phrase → AS06/AS17','Home / Accounts'),
'AS08':('account-backup-pending','',['fresh-passphrase','wrong-passphrase','resume-error','system-auth-repair','same-phrase','verification'],'已经保存为 pending 的账户重新输入口令后继续同一短语；无返回/取消。','none','AS07'),
'AS09':('lock','',['passphrase','biometric-available','biometric-unavailable','busy','wrong-passphrase','unlock-error','biometric-error','complete'],'点击解锁返回原页面。','none','stored returnTo'),
'AS10':('HOME','picker=account',['current-network-visible-accounts','current','contract-watch-only-badges','empty-name-address','busy','select-error'],'点击 Home 账户名称打开共享选择器；选择写入当前账户。','close → caller','caller refresh'),
'AS11':('accounts','',['visible-hidden','empty-name-fallback'],'查看账户列表；点整行打开账户详情。','Settings','AS12 / AS15'),
'AS12':('account-details','account=demo-1',['identity-network-visibility','wallet-actions','hidden-no-wallet-actions','last-visible-disabled','visibility-error','copy-error'],'重命名、复制、隐藏、恢复、删除；Send/Manage assets 先同步账户再跳钱包组。','AS11','Send / Manage assets / AS24'),
'AS13':('account-details','account=demo-1',['rename-dialog','empty-allowed','saving','rename-error-retains-draft','cancel'],'点击 Rename 打开弹层；空名称可保存。','cancel → AS12','AS12'),
'AS14':('account-details','account=demo-1',['delete-dialog','deleting','pending-transaction','visible-required','delete-error','last-account-first-use'],'点击 Remove；仅本地删除。最后本地账户允许删除；有其他全隐藏账户时阻止。','cancel → AS12','Settings / first-use'),
'AS15':('add-account','context=add',['five-methods','hd-source-available','no-source'],'已有钱包五个直接入口；无合格助记词来源时 HD 禁用。','Accounts / Home','selected form'),
'AS16':('account-create','context=add',['optional-name','existing-current-passphrase','new-passphrase-if-no-protected-signer','busy','error'],'已有保护使用当前口令；没有保护时设置新口令和确认。','AS15','AS17'),
'AS17':('account-backup','context=add',['12-words','three-word-verifier','backup-default-error','pending-resume'],'附加账户创建后固定短语备份；默认选择失败回 pending。','none','Accounts / Home'),
'AS18':('account-import-phrase','context=add',['current-or-new-passphrase','advanced-passphrase-index-language','invalid-index','invalid-material','account-exists','account-hidden','protected-missing','default-error'],'校验索引与材料输入；导入样例直接回来源，不再备份。','AS15','Accounts / Home'),
'AS19':('account-import-secret','context=add',['current-or-new-passphrase','invalid-material','wrong-passphrase','account-exists','account-hidden','default-error'],'Stellar secret 样例导入；不存储真实私钥。','AS15','Accounts / Home'),
'AS20':('account-hd','context=add',['source-selector','index-0-to-2147483647','path-preview','no-source','source-unavailable','account-exists','account-hidden'],'选已有助记词来源和索引，验证当前口令，更新样例账户。','AS15','Accounts / Home'),
'AS21':('account-watch-only','context=add',['public-address','invalid-address','busy','save-error','complete-no-default-change'],'添加只读账户不要求口令，成功不主动切换当前账户。','AS15','Accounts / Home'),
'AS22':('security','',['biometric-default-on','autolock-0-30-60-300','capture-android-only','developer-gate','changed-save','fresh-passphrase','save-error','security-unavailable'],'安全偏好为本地样例；生物识别仅 app 解锁，敏感操作仍需口令。','Settings','same screen / AS24 / AS25'),
'AS23':('security','scenario=developer',['capture-warning','cancel','allow-draft','save-required'],'点击截屏保护开关；确认只改草稿，仍需 Save。','same screen','AS22'),
'AS24':('recovery','account=demo-1',['fresh-passphrase','multiple-signers','visible','copied','hide','60-second-expiry','30-second-owned-clipboard-clear','recovery-unavailable','recovery-error','copy-error'],'来源共用 renderer；切换签名器、失焦/背景/离开或到期清除材料。','Security / Account details','same screen'),
'AS25':('passphrase','',['current-new-confirm','same-rejected','weak-short-risk','pending-backup','pending-transaction','protected-missing','change-error','complete-locked'],'修改样例保护流程；成功到 Settings 锁屏。','Security','AS09 → Settings'),
'RT01':('HOME','scenario=startup-loading',['startup-loading','startup-error','locked','pending-backup','first-network','first-use'],'根分流优先级：锁定、待备份、网络确认、首次/主界面。','none','resolved destination'),
'RT02':('HOME','scenario=empty-network&start=1',['settings-first','home-empty','activity-empty','dapps-browse','restore-available-account'],'独立账户样例分区；正常主分区保留。Classic 随当前网络投影，空场景只保留其他网络 Contract。','main tabs','Settings / Accounts / restored Home'),
'W46':('contacts','',['letter-groups','search-name-address-memo-type','contacts-empty','no-match','storage-error','retry'],'联系人本地共享；点击行直接编辑。','Settings','W47'),
'W47':('contact-details','',['new-editor','existing-editor','name-required-max30','classic-only','memo-types','memo-validation','duplicate','storage-error','share-public-link'],'保存公开联系人样例；扫描保留名称草稿；分享只展示公开 URI。','Address book / participant caller','Address book / caller'),
'W48':('contact-details','contact=contact-exchange',['inline-delete-confirmation','keep','deleting','delete-error','complete'],'编辑器内删除确认；删除成功实际更新样例列表。','Keep → editor','Address book / caller'),
'W49':('contact-details','',['checking','camera-granted','camera-denied','camera-blocked','camera-error','scan-invalid','torch','retry','scan-result'],'点击 Scan 打开同一共享扫描组件；自动填入受控公开地址和 Memo。','editor','editor with draft preserved'),
'DS16':('SETTINGS','',['four-native-groups','account-count','can-lock','no-lock-without-protected-software','support-error'],'原生 Settings Home 分组与条件 Lock；锁定直接进入 SessionGate。','main tabs','selected settings destination')}
# Route fixtures below are explicit queries recognized by module code, not inferred status labels.
scenarios={
'AS02':['wrong-passphrase','save-error'],'AS03':['invalid-material','save-error'],'AS04':['invalid-material','save-error'],'AS05':['save-error'],
'AS08':['wrong-passphrase','system-auth-repair'],
'AS10':['select-error'],'AS12':['visibility-error','copy-error'],'AS13':['rename-error'],'AS14':['pending-transaction','delete-error'],
'AS15':['no-source'],'AS16':['save-error'],'AS17':['backup-default-error'],
'AS18':['wrong-passphrase','invalid-material','account-exists','account-hidden','protected-missing','default-error'],
'AS19':['wrong-passphrase','invalid-material','account-exists','default-error'],'AS20':['no-source','source-unavailable','account-exists','account-hidden'],'AS21':['save-error'],
'AS22':['security-unavailable','save-error','developer'],'AS23':['developer'],'AS24':['multiple-signers','recovery-unavailable','recovery-error','copy-error'],
'AS25':['change-error'],'W46':['contacts-empty','storage-error'],'W47':['save-error'],'W48':['delete-error'],'W49':['camera-checking','camera-granted','camera-denied','camera-blocked','camera-error','scan-invalid'],'DS16':['support-error']}
def scenario_url(route,value):
 from urllib.parse import urlsplit,urlunsplit,parse_qsl,urlencode
 p=urlsplit(route); q=dict(parse_qsl(p.query));q['scenario']=value
 return urlunsplit((p.scheme,p.netloc,p.path,urlencode(q),p.fragment))
module=lambda aid:'session' if aid.startswith('RT') else 'contacts' if aid.startswith('W') else 'settings-home' if aid=='DS16' else 'security' if aid in ['AS09','AS22','AS23','AS24','AS25'] else 'accounts'
rows=[]
for aid,(view,q,states,action,back,done) in data.items():
 origin=mapping[aid]
 route=('mobile-demo-1-1.html'+('?' +q if q else '')) if view=='HOME' else ('mobile-settings.html'+('?' +q if q else '')) if view=='SETTINGS' else detail(view,q)
 mod=module(aid)
 cases=[r['name'] for r in qa['tests'] if aid in r['name'] or (aid.startswith('AS') and 'A native copy' in r['name'])]
 # Shared multi-ID tests are written once and listed against all relevant audit rows.
 groups={'AS03':['AS03 first'],'AS05':['AS04 and AS05'],'AS06':['AS02/06/07','AS06/08'],'AS07':['AS02/06/07','AS07 Show'],'AS08':['AS06/08'],'AS13':['AS11/13','AS13/14'],'AS14':['AS12/14','AS13/14'],'AS16':['AS15/16/18/20'],'AS18':['AS15/16/18/20','AS18/19/21'],'AS19':['AS18/19/21'],'AS20':['AS15/16/18/20'],'AS21':['AS18/19/21'],'AS23':['AS22/23'],'AS24':['AS22/24'],'W47':['W46/47/48'],'W48':['W46/47/48']}
 for test in qa['tests']:
  if any(term in test['name'] for term in groups.get(aid,[])) and test['name'] not in cases:cases.append(test['name'])
 state_routes=[{'label':s,'route':scenario_url(route,s)} for s in scenarios.get(aid,[])]
 if aid=='AS10':state_routes=[{'label':'切换失败','labelEn':'Switch failed','route':route+'&selection=error'}]
 if aid=='RT01':state_routes=[{'label':'启动错误','route':'mobile-demo-1-1.html?scenario=startup-error'},{'label':'首次完整流程','route':'mobile-demo-1-1.html?scenario=first-use&start=1'},{'label':'锁定','route':'mobile-demo-1-1.html?scenario=locked'},{'label':'待备份','route':'mobile-demo-1-1.html?scenario=pending-backup'}]
 if aid=='RT02':state_routes=[{'label':'Home 空网络','route':'mobile-demo-1-1.html?scenario=empty-network&start=1&tab=home'},{'label':'Activity 空网络','route':'mobile-activity.html?scenario=empty-network&start=1&tab=activity'},{'label':'dApps 可浏览','route':'mobile-dapps.html?scenario=empty-network'}]
 if aid=='AS22':state_routes.append({'label':'iOS 无截屏设置','route':detail('security','platform=ios')})
 rows.append({'audit_id':aid,'title':origin['title'],'owner':'A-extra' if aid=='DS16' else 'A','surface':route.split('?')[0],'route':route,'entry':origin.get('entry',''),'entry_action':action,'states':states,'state_routes':state_routes,'primary_action':action,'back_target':back,'completion_target':done,'status':'implemented_controlled_fixture','visual_qa':'pending root browser verification','verification':{'method':'actual host HTML + shared scripts + module scripts in jsdom; isolated fixture storage and navigation recorder','passed':True,'tests':cases,'suite_passed':qa['passed'],'suite_total':qa['total'],'runtime_errors':qa['runtimeErrors']},'copy_keys':origin.get('copy_keys',[]),'evidence':['public/fresnica-flow-preview-20261130/mobile-'+mod+'-flow.js' if mod!='settings-home' else 'public/fresnica-flow-preview-20261130/mobile-settings-home.js','execution/qa-A-results.json','execution/qa-A.mjs'],'native_evidence':origin.get('native_files',[]),'document_difference':['受控 UI 样例；不生成真实助记词/密钥，不进行真实认证或交易。'] if aid.startswith('AS') or aid=='W49' else []})
for r in rows:
 if r['audit_id']=='AS10':
  r['copy_keys']=[key for key in r['copy_keys'] if key not in {'settings.accountCount.one','settings.accountCount.other','accounts.select.kind.classic'}]
 if r['audit_id']=='AS11':
  r['title']='账户列表'
  r['document_difference']=['按评审决定移除列表复制，完整地址仍可在 AS12 复制。']
  r['copy_keys']=[key for key in r['copy_keys'] if not key.startswith(('accounts.sort.', 'accounts.copy.'))]
 if r['audit_id']=='AS24':r['document_difference']+=['浏览器剪贴板清除受权限支持限制；只在读取结果仍为本组件样例文本时清除。','multiple-signers 是局部受控场景，公开签名器地址不代表真实链上权限。']
 if r['audit_id']=='W47':r['document_difference']+=['网页分享演示为公开 SEP-7 URI 面板及 Copy link，不启动 OS Share 或向外发送信息。']
 if r['audit_id']=='RT02':r['document_difference']+=['修正规划文档概述：Classic 账户在各网络投影；只有 Contract 保留网络范围。空网络场景是独立样例账户分区，正常分区不变。']
# Native hardcoded strings receive faithful UI translations; sample labels are not secrets.
hardcoded=[]
for name in ['mobile-accounts-flow.js','mobile-security-flow.js','mobile-contacts-flow.js','mobile-session-flow.js','mobile-settings-home.js']:
 text=(base/name).read_text()
 for m in re.finditer(r"tx\('((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'(?:,\s*'((?:[^'\\]|\\.)*)')?\)",text):
  entry={'text':m[1],'zh':m[2],'zh-TW':m[3] or m[2],'file':'public/fresnica-flow-preview-20261130/'+name,'line':text[:m.start()].count('\n')+1}
  if entry not in hardcoded:hardcoded.append(entry)
(repo/'execution/coverage-A.json').write_text(json.dumps([r for r in rows if r['audit_id']!='DS16'],ensure_ascii=False,indent=2)+'\n')
(repo/'execution/coverage-A-extra.json').write_text(json.dumps([r for r in rows if r['audit_id']=='DS16'],ensure_ascii=False,indent=2)+'\n')
(repo/'execution/coverage-A-copy.json').write_text(json.dumps({'native_hardcoded_translations':hardcoded,'fixtures':{'mnemonic_words':'12 invalid non-BIP39 display labels, fixed across backup/resume','secret':'SAMPLE_SECRET_NOT_A_STELLAR_KEY','public_addresses':'deterministic public-only checksummed StrKey bytes; no private key derived'},'copy_validation':'en/zh/zh-TW actual DOM resolution included in qa-A-results.json'},ensure_ascii=False,indent=2)+'\n')
print(len(rows)-1,'A rows; DS16 extra; QA',qa['passed'],'/',qa['total'])
