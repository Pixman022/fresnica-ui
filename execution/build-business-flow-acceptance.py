import json,re,hashlib
from pathlib import Path
from datetime import datetime,timezone
repo=Path(__file__).resolve().parents[1]
workspace=repo.parents[1]
execution=repo/'execution'
plan=workspace/'artifacts/Fresnica_六小时页面完善执行计划_2026-11-30.md'
text=plan.read_text();appendix=text[text.index('## 12 二十五条流程验收记录'):]
plan_flows=[]
for match in re.finditer(r'^### (F\d{2}) (.+)\n([\s\S]*?)(?=^### F\d{2} |\Z)',appendix,re.M):
 fid,title,body=match.groups();steps=re.findall(r'^\d+\. (.+)$',body,re.M);condition=re.search(r'^条件：(.+)$',body,re.M)
 plan_flows.append({'id':fid,'title':title,'document_steps':steps,'document_conditions':condition[1] if condition else ''})
assert len(plan_flows)==25
sources={}
for key,name,field in [('A','qa-A-results.json','tests'),('B','wallet-dom-test-results.json','results'),('C','verification-C.json','checks'),('R','verification-root.json','results')]:
 raw=(execution/name).read_bytes();obj=json.loads(raw);checks=[]
 for i,item in enumerate(obj[field],1):checks.append({'id':key+str(i).zfill(2),'name':item['name'],'passed':item.get('passed',item.get('status')=='passed')})
 sources[key]={'file':'execution/'+name,'sha256':hashlib.sha256(raw).hexdigest(),'passed':sum(x['passed'] for x in checks),'total':len(checks),'generated_at':obj.get('generatedAt',obj.get('timestamp')),'checks':checks,'kind':'DOM / 受控样例状态自动检查'}
coverage={}
for name in ['coverage-A.json','coverage-A-extra.json','coverage-B.json','coverage-C.json','coverage-C-extra.json','coverage-root.json']:
 for row in json.loads((execution/name).read_text()):coverage[row['audit_id']]=row

def ids(start,end,prefix):return [prefix+str(i).zfill(2) for i in range(start,end+1)]
flow_ids={
'F01':['RT01','RT02','AS01','AS08','AS09','DS22','W35'],
'F02':['RT01','RT02','AS01','AS08','AS09','DS22'],
'F03':['AS01','AS02','AS06','AS07'],
'F04':['AS03','AS04'],
'F05':['AS10']+ids(15,21,'AS')+['AS07','AS08'],
'F06':['AS06','AS07','AS08','AS17'],
'F07':ids(10,14,'AS'),
'F08':['AS09','AS22','AS23','AS24','AS25'],
'F09':ids(1,12,'W')+['AS12'],
'F10':ids(24,30,'W')+ids(33,35,'W')+['AS12'],
'F11':['W31','W32'],
'F12':ids(36,42,'W')+['DS01'],
'F13':['W03']+ids(13,16,'W'),
'F14':['W17','W18','W21','W22'],
'F15':['W03','W19','W20','W21','W22'],
'F16':ids(43,50,'W'),
'F17':['W23'],
'F18':ids(1,8,'DS'),
'F19':['DS08','DS09','DS10','DS12'],
'F20':['DS11','DS12','DS13','W23'],
'F21':['DS03','DS15'],
'F22':['DS01','DS04','DS16','DS17','DS18','DS19'],
'F23':['DS20','DS21','DS22','DS23','DS24'],
'F24':['DS25','DS26'],
'F25':['DS28','DS29']}
entries={
'F01':'mobile-demo-1-1.html?scenario=first-use&start=1','F02':'mobile-demo-1-1.html?scenario=startup-loading','F03':'mobile-demo-1-1.html?scenario=first-use&start=1','F04':'mobile-demo-1-1.html?scenario=first-use&start=1',
'F05':'mobile-settings-detail.html?view=add-account&context=add','F06':'mobile-settings-detail.html?view=account-backup-pending','F07':'mobile-settings-detail.html?view=accounts','F08':'mobile-settings-detail.html?view=security',
'F09':'mobile-demo-1-1.html','F10':'mobile-send.html','F11':'mobile-receive.html','F12':'mobile-swap.html','F13':'mobile-demo-1-1.html?category=claimable','F14':'mobile-markets.html','F15':'mobile-demo-1-1.html?category=pools','F16':'mobile-activity.html','F17':'mobile-demo-1-1.html?category=contracts',
'F18':'mobile-dapps.html','F19':'mobile-dapp-browser.html?request=transaction','F20':'mobile-dapp-browser.html?request=authorization','F21':'mobile-dapps.html?tab=recent','F22':'mobile-settings-detail.html?view=general','F23':'mobile-settings-detail.html?view=advanced','F24':'mobile-settings-detail.html?view=privacy','F25':'mobile-settings-detail.html?view=terms'}
# Each selector below must resolve to a concrete passing assertion in a saved report.
selectors={
'F01':{'A':['RT01 lock/pending/network','RT02 empty-network','AS09 unlock'],'R':['First-use and empty-network','All external-link blocked']},
'F02':{'A':['RT01 lock/pending/network','RT02 empty-network','AS09 unlock'],'C':['DS22 retained Testnet'],'R':['First-use and empty-network']},
'F03':{'A':['AS01 first','AS02/06/07','AS07 Show phrase'],'B':['New inactive account']},
'F04':{'A':['AS03 first import','AS04 and AS05']},
'F05':{'A':['AS15/16/18/20','AS17 additional backup','AS18/19/21','AS10 picker'],'B':['New inactive account']},
'F06':{'A':['AS06/08 interruption','AS17 additional backup','AS07 Show phrase']},
'F07':{'A':['AS10 picker','AS11/13 sort','AS12/14 last visible','AS13/14 rename']},
'F08':{'A':['AS22/23 security','AS24 recovery','AS25 change','AS22/24 platform','AS09 unlock']},
'F09':{'B':['Trustline add review','Trustline limit floor','Home native reserve','Add asset explicit','Asset missing reserve','Home fiat toggle'],'R':['Host dependency order and initial rendering: mobile-manage-assets.html']},
'F10':{'B':['Amount maximum','Send amount validation','Send read-only gate'],'A':['W26 shared picker'],'R':['Request public address','Request rejects malformed','All external-link blocked']},
'F11':{'R':['Request public address','Request QR encodes','Request draft survives','Actions closes on context']},
'F12':{'B':['Swap quote invalidation','Actions source loading'],'R':['Actions conditional Activity']},
'F13':{'B':['Claimable grouping','Claimable inline authorization','Orders and Claimable cancel']},
'F14':{'B':['SDEX create picker','SDEX cancellation','Orders and Claimable cancel']},
'F15':{'B':['Pool partial disables']},
'F16':{'B':['Activity nine types','Activity operation families','Extended operation families','Participant address-only'],'A':['W46/47/48 contacts','W49 scanner preserves','W49 denied/blocked']},
'F17':{'B':['Home native reserve'],'C':['DS13 tracks same']},
'F18':{'C':['DS02 directory tab','DS04 URL rejection','DS04 native URL policy','DS04 scanned URL','DS04 external browser failure','DS05 browser history','DS06 disconnect','DS07 details appear','DS08 allow once','DS08 context change','DS02 unavailable sample']},
'F19':{'C':['DS09/10/11 distinct','DS09 Memo gate','DS12 signing failure','DS09 all supported','DS09 uncertain trustline','DS12 changed Memo']},
'F20':{'C':['DS09/10/11 distinct','DS13 tracks same','DS12 signing failure']},
'F21':{'C':['DS03 delete and clear','DS08 allow once','DS06 disconnect','DS15 current-network','DS15 loading']},
'F22':{'C':['DS17 preferences persist','DS18 image mode','DS19 59 language','DS04 scanned URL','C modal content switches'],'R':['Actions conditional Activity'],'A':['DS16 native menu']},
'F23':{'C':['DS20 logs hidden','DS22/24 Mainnet','DS23 sheet add','DS24 invalid','DS22 retained Testnet','DS24 pending submission','DS24 context change'],'R':['Classic projection'],'A':['RT02 empty-network']},
'F24':{'C':['DS25/26 avatar consent']},
'F25':{'C':['DS28 pending terms','DS29 failure page']}}
back_and_complete={
'F01':('启动错误无凭空添加的重试按钮；后台隐藏产品；锁屏不提供越过认证的返回。','根状态满足条件后转至待备份、首次网络、首次方式、主界面或付款链接审阅。'),
'F02':('pending 优先于首次网络；初次网络页没有普通返回。','完成必要步骤后进入 MainTabs；不会把 pending 当普通就绪。'),
'F03':('创建表单返回方式选择清敏感输入；备份父屏无返回/取消；验证可显示完整短语并清答案。','三词正确后样例 backupStatus=confirmed，直接回 Home；新创建账户未激活且余额为0。'),
'F04':('表单返回方式选择；无效材料留在表单。','样例导入标记为 imported（对应不需新备份的界面分支），直接回主流程。'),
'F05':('返回正确来源；创建后的备份父屏不新增取消；导入错误留原表单。','新建确认备份，导入/HD 直接完成；只读添加不主动切当前账户。新建/派生账户为未激活零余额样例。'),
'F06':('失焦/后台清词与答案；再次显示需新口令；不能重新生成材料跳过 pending。','同一短语确认成功清 pending；默认选择/完成失败保留 pending。'),
'F07':('重命名取消保留旧名；删除 Keep 返回详情；失败保留记录及必要草稿。','排序/标签/可见性写入本版本样例；最后本地账户删除后进入首用，有其他全隐藏账户时阻止删除。'),
'F08':('隐藏/离开/到期清恢复材料；更改口令失败不完成，返回 Security。','更改成功走锁屏，解锁后回 Settings；生物识别不替代敏感操作的新鲜口令。'),
'F09':('目录/手动选择取消返回调用方；审阅返回相应配置；过期上下文使旧审阅失效。','受控结果后 Done 回 Home；完整管理入口来自账户详情，限额修改留在完整管理宿主。'),
'F10':('授权取消回复核并清口令；上下文失效不能沿旧复核提交。','submitted/uncertain/rejected 为不同受控结果；Done 回 Home。'),
'F11':('扫码关闭恢复原请求草稿；结果关闭仍保留金额、Memo与附言。','生成可复制/可分享的公开 URI 或二维码；不签名、不发送资产。'),
'F12':('报价或上下文变化使旧复核/口令无效；授权返回复核。','不同结果及待决核查保持原哈希；历史内核查不重复记账。'),
'F13':('审阅 Back 回领取列表；准备阶段取消时不允许晚到回调再弹审阅。','页内授权后显示结果/核查；Done 回列表刷新且样例只修改一次。'),
'F14':('创建/编辑/取消配置有对应返回；准备阶段取消不弹迟到审阅。','必须经过确切审阅与页内授权；结果 Close 回订单列表。'),
'F15':('配置/审阅可返回池持仓；部分退出不得同时关闭份额授信线。','结果/未决核查后 Close 回池持仓；没有额外新建池或存入池表单。'),
'F16':('筛选取消丢弃草稿；联系人编辑取消不覆盖原输入；扫描关闭保留编辑草稿。','活动详情保持交易原 Memo；联系人保存/删除更新公开样例并回原上下文。'),
'F17':('移除只移除本版本跟踪记录；未可用的余额保留未知/失败状态。','添加/刷新/移除使用同一账户+网络+合约三键记录；不产生签名/交易。'),
'F18':('核对网站可取消；打开失败保留核对；文档来源或上下文变化清一次性权限。','目录、手动、Recent/FEX使用各自条件；允许后进入受控浏览器及当前来源权限上下文。'),
'F19':('返回审阅清口令；更改 Memo 版本重新确认；失败可重试；过期须重新发起。','普通受控签名结果回网站；信任线模拟结果保持原哈希，不宣称链上已提交。'),
'F20':('授权或跟踪可取消；失效请求不能沿旧口令继续。','授权签名与跟踪结果不同；跟踪复用 W23 三键记录，重复跟踪不重复保存。'),
'F21':('清访问历史需确认；只影响当前网络记录；撤权失败留列表。','访问记录和权限各自修改；撤销选定 origin/account/network，不扩大到同来源其他账户。'),
'F22':('保存失败保留旧偏好；图片模式不可用时不生成不存在的预设。','语言/主题/偏好本地保存；中文FEX替换底栏，Activity仍可从Actions进入。'),
'F23':('节点验证/切换的上下文失效不保存；同网恢复节点与跨网切换分别处理。','全屏添加不自动换节点；弹层另问Use now；切网后旧复核/报价失效，按网络读取。'),
'F24':('外部头像未确认时保持关闭；重复当前版本同意不再次弹。','三类偏好独立；头像同意为v2；关闭清对应缓存。'),
'F25':('Terms无同意按钮；支持打开失败才走不可用页。','只展示当前参考/待发布正文状态；支持只指向固定官方URL，不记录协议接受。')}
remaining={
'F01':['待在同一次浏览器会话补“就绪时外部请求→审阅→Send”完整往返；自动报告不证明真实 OS Deep Link。'],
'F02':['多 pending signer 或异常账户关联的错误条件未有独立记录/断言，不能据启动通用错误页宣称该异常通过。','后台隐藏和自动锁定的实际浏览器前后台时序尚未有手测记录。'],
'F03':['320英文亮色备份已实测无横向溢出；360英文深色备份仅作视觉观察，未读取该状态最终尺寸。360另有中文深色dApp取消页的几何记录，不能挪作备份页证明。','较短口令接受风险、错误三词及返回清空已由DOM覆盖，未另作浏览器全分支复测。'],
'F04':['两种首次导入的浏览器完整点击链尚未记录；现有证据为受控DOM。'],
'F05':['已有钱包的五种方式、两种保护条件及不同来源返回尚未逐一浏览器跑完。'],
'F06':['真实切出/切回浏览器及默认选择失败的可见恢复分支尚未手测。'],
'F07':['浏览器未逐一记录排序、空名称、隐藏/恢复与删除确认；实际剪贴板成功/拒绝也未单列。'],
'F08':['浏览器权限下剪贴板30秒清除、60秒隐藏和更改口令→锁定→解锁完整链未单列手测。'],
'F09':['资产目录→添加→审阅→授权→结果、修改限额和移除授信线尚未逐一浏览器跑完。'],
'F10':['联系人→12.5 XLM复核→滑动授权→独立口令→submitted已观察；Done返回Home尚无单独通报。','uncertain/rejected与外部请求预填后完整发送链仍需浏览器复核。'],
'F11':['收款/请求/扫码返回已观察；复制、系统分享可用性以及各URI错误态未全部手测。'],
'F12':['strict_receive、报价过期与未决核查未有单独浏览器记录。'],
'F13':['风险标记/恢复和时间禁领交互尚未逐项手测；已观察锁定XLM实际“3天后解锁”文案，不代表全部时间条件组合已验证。','领取拒绝、不确定及后续核查/失败等结果分支尚需浏览器复查。'],
'F14':['新建订单成功主链及审阅滚动归顶已浏览器观察；修改、取消订单与未决核查仍需浏览器完整往返。'],
'F15':['自动证据明确覆盖部分退出/滑点/精确最小值审阅；池授权到结果及Close仍需浏览器链路。'],
'F16':['参与方菜单→保存联系人→返回原详情的跨模块浏览器链，及各种活动类型尚未手测完。'],
'F17':['本地跟踪的刷新/移除链及未知余额状态尚未浏览器观察；不将UI样例等同真实RPC读数。'],
'F18':['Orbit请求入口→网站连接→仅此一次→交易审阅已观察；目录新鲜/缓存、手动/Recent/FEX与系统浏览器失败分支目前以DOM证据为主。'],
'F19':['交易审阅字段及Reject→请求已取消已观察；消息签名、合约授权、实际进入口令签名完成、Memo变化、过期和签名失败仍需浏览器逐态复查。'],
'F20':['独立合约授权与跟踪请求的浏览器完成/取消未单列观察。'],
'F21':['访问清理与权限撤销的浏览器完整往返尚未记录。'],
'F22':['主题/语言与FEX/Activity跨页联动已有DOM证据，浏览器全组合未记录。'],
'F23':['首次网络确认已在创建链观察，但开发者开启/关闭、节点增删切换及dApp恢复还未完成浏览器矩阵。'],
'F24':['外部头像同意v2、关停清缓存、三类偏好独立的浏览器观察未单列。'],
'F25':['Terms与官方支持失败页有DOM证据；外部网站实际可打开性未在本草案新增核实。']}

browser=[
{'id':'BR01','source_type':'parent_agent_message','source':'主控直接通报：first-use network→AS01四选项→创建→12词→随机5/6/8验证→Home','status':'observed','audit_ids':['DS22','AS01','AS02','AS06','AS07','W01'],'flow_ids':['F01','F02','F03','F23'],'locale_theme':'主链通报未注明','observation':'首次网络确认后显示4种方式；创建只有名称、口令、确认；固定12词后验证第5/6/8位；成功直接Home，没有旧版后置地址/安全/名称/恭喜链。','limits':'仅这条成功主链；不包含全部导入、弱口令或错误分支。'},
{'id':'BR02','source_type':'parent_agent_message','source':'主控直接通报：Receive→Request→Scan→结果→关闭恢复草稿','status':'observed','audit_ids':['W31','W32','W34'],'flow_ids':['F11'],'locale_theme':'此链通报未注明','observation':'收款进入请求，扫描后查看结果，关闭返回时金额、Memo和附言均保留。','limits':'未由该记录证明所有复制/分享权限和解析错误分支。'},
{'id':'BR03','source_type':'parent_agent_message','source':'root 前序浏览器直接观察；本轮由主控确认记录','status':'observed_by_root','audit_ids':['W37','W39','W40','W41'],'flow_ids':['F12'],'locale_theme':'中文/深色','observation':'中文深色：Actions → Swap来源资产选择 → XLM → 100 → 报价30 USDC → 交易审阅 → 滑动 → 独立App Passphrase（空确认禁用）→ 取消返回审阅 → 重新授权 → 受控口令 → 已提交与历史。','limits':'主控在前序浏览器会话直接观察，未另存截图文件；不代表其他报价、路径或异常状态均已手测。'},
{'id':'BR04','source_type':'parent_agent_message','source':'主控直接通报：响应式台AS06 320亮色、360深色','status':'observed','audit_ids':['AS06','AS07'],'flow_ids':['F03','F06'],'locale_theme':'EN/light 320；EN/dark 360','observation':'320实际iframe与document均320，横向溢出0；12词不拆行，Verify backup可进入随机词位。360深色备份卡/字号视觉正常。','measurements':[{'requested_width':320,'iframe_width':320,'document_width':320,'horizontal_overflow':0,'theme':'light','language':'en'},{'requested_width':360,'iframe_width':None,'document_width':None,'horizontal_overflow':None,'theme':'dark','language':'en','visual':'备份卡与字号正常'}],'limits':'360未单独读取最终尺寸，不标无溢出；没有借这两张状态宣称所有A页面通过。'},
{'id':'BR05','source_type':'parent_agent_message','source':'主控直接通报：W32 中文亮色390外壳及仅手机','status':'observed','audit_ids':['W32'],'flow_ids':['F11'],'locale_theme':'zh/light 390','observation':'实际iframe/document均390，无横向溢出；点击既有全屏按钮切到仅手机仍为390且无溢出；长公钥正常换行。','measurements':[{'requested_width':390,'iframe_width':390,'document_width':390,'horizontal_overflow':0,'mode':'gallery'},{'requested_width':390,'iframe_width':390,'document_width':390,'horizontal_overflow':0,'mode':'phone-only'}],'limits':'限定W32与已描述状态，不替代所有请求条件的手测。'},
{'id':'BR06','source_type':'parent_agent_message','source':'主控直接通报：Send 393→联系人→busy→12.5XLM复核','status':'observed_partial_flow','audit_ids':['W24','W06','W25','W26','W28'],'flow_ids':['F10'],'locale_theme':'zh/light 393','observation':'实际iframe/document均393，无横向溢出；仅手机资产Sheet完整发行方56字两行，余额/取消可见。选择Exchange联系人自动填公开地址及Memo ID 20261130；准备busy全部输入禁用；已见12.5 XLM付款复核、源/目标/费用/到期信息。','measurements':[{'requested_width':393,'iframe_width':393,'document_width':393,'horizontal_overflow':0}],'limits':'此条仅覆盖到复核；后续授权与submitted见BR07。两条均未通报Done返回。'},
{'id':'BR07','source_type':'parent_agent_message','source':'主控直接通报：付款复核→滑动授权→App Passphrase→付款已提交','status':'observed_partial_flow','audit_ids':['W28','W29','W30'],'flow_ids':['F10'],'locale_theme':'接续zh/light 393发送链；本次未另报尺寸','observation':'W28后滑动授权，进入独立App Passphrase；空输入时确认禁用。输入受控样例口令后，W30显示付款已提交、hash、ledger，Exchange已保存联系人完整可见。','limits':'受控UI样例，不是链上提交；未单独通报Done→Home及uncertain/rejected。'},
{'id':'BR08','source_type':'parent_agent_message','source':'主控直接通报：Orbit连接→仅此一次→交易审阅→Reject→请求已取消','status':'observed_partial_flow','audit_ids':['DS05','DS08','DS09'],'flow_ids':['F18','F19'],'locale_theme':'zh/dark；430审阅，360/768/1280取消后状态','observation':'DS09预设先要求Orbit网站连接，选择仅此一次后进入交易审阅，看到origin、network、source、sequence、fee、memo、time、hash和Payment 2.5 XLM；Reject后回到请求已取消。430审阅长公钥正常换行；取消后360、768、1280均无横向溢出，768/1280恢复原gallery侧栏。','measurements':[{'requested_width':430,'iframe_width':430,'document_width':430,'horizontal_overflow':0,'state':'transaction-review'},{'requested_width':360,'iframe_width':360,'document_width':360,'horizontal_overflow':0,'state':'request-cancelled'},{'requested_width':768,'iframe_width':768,'document_width':768,'horizontal_overflow':0,'state':'request-cancelled','gallery_sidebar':True},{'requested_width':1280,'iframe_width':1280,'document_width':1280,'horizontal_overflow':0,'state':'request-cancelled','gallery_sidebar':True}],'limits':'只观察连接、审阅与拒绝；不证明DS12签名授权或签名完成。360几何属于dApp取消页，不属于英文深色备份页。'},
{'id': 'BR09', 'source_type': 'parent_agent_message', 'source': '主控直接通报：Claim USDC25详情→More全字段→准备→页内授权→confirmed→Done回列表', 'status': 'observed_success_flow', 'audit_ids': ['W13', 'W14', 'W15', 'W16'], 'flow_ids': ['F13'], 'locale_theme': '主控通报含中文锁定文案；主题与视口宽度未单独注明', 'observation': '查看USDC 25领取详情并展开More全部技术字段，准备后进入领取Review；在审阅页输入公开受控假口令，滑动确认后看到confirmed、hash与ledger。Done返回领取列表，已领取的USDC项移除。另实际看到锁定XLM的“3天后解锁”文案，已替换占位符。', 'limits': '这是受控UI成功领取主链，不是链上领取；风险标记/恢复、全部时间条件、拒绝、不确定与后续核查分支未因此视为人工全测。'},
{'id': 'BR10', 'source_type': 'parent_agent_message', 'source': '主控直接通报：SDEX100 XLM@0.15→新审阅归顶→页内授权→确认→Close→列表新增31742055', 'status': 'observed_success_flow', 'audit_ids': ['W17', 'W18', 'W21', 'W22'], 'flow_ids': ['F14'], 'locale_theme': '本次主控通报未单独注明语言、主题与视口宽度', 'observation': '从已滚动168的挂单表单准备100 XLM、价格0.15的新订单。进入审阅后实测.wallet-sheet-body的scrollTop=0、clientHeight=492、scrollHeight=1078，审阅说明、网络与来源账户从首屏可见。输入公开受控假口令并确认后，Close回订单列表，出现新订单31742055。', 'scroll_measurement': {'target': '.wallet-sheet-body', 'form_scroll_top_before_review': 168, 'review_scroll_top': 0, 'client_height': 492, 'scroll_height': 1078, 'unit': 'CSS px'}, 'limits': '仅覆盖这条新建订单成功链及审阅归顶复验；不是真实链上挂单，不替代修改、取消、未决核查或Claim/Pool全部布局的人工复核。滚动读数不充作新增响应式视口样本。'}]

flows=[]
for item in plan_flows:
 fid=item['id'];matched=[]
 for suite,terms in selectors[fid].items():
  for term in terms:
   hits=[r for r in sources[suite]['checks'] if term in r['name']]
   assert hits,(fid,suite,term)
   for hit in hits:
    assert hit['passed'],(fid,hit)
    if hit['id'] not in [r['test_id'] for r in matched]:matched.append({'suite':suite,'test_id':hit['id'],'test_name':hit['name'],'source_file':sources[suite]['file'],'passed':True})
 audit=flow_ids[fid];assert all(a in coverage for a in audit),(fid,audit)
 observations=[x['id'] for x in browser if fid in x['flow_ids']]
 direct=[x for x in browser if x['id'] in observations and x['source_type']=='parent_agent_message']
 status='浏览器已观察部分步骤；DOM证据通过' if direct else '浏览器转述待主控确认；DOM证据通过' if observations else 'DOM证据通过；浏览器待复核'
 if fid=='F03':status='成功主链已观察；DOM关键分支通过，非全状态手测'
 if fid=='F10':status='联系人至submitted已观察；Done与其他结果未手测完'
 if fid=='F13':status='USDC25领取至Done回列表已观察；风险与其他结果未手测完'
 if fid=='F14':status='新建订单至列表新增已观察，审阅归顶已复验；修改/取消/未决待浏览器复核'
 if fid=='F19':status='交易审阅与拒绝已观察；签名完成仍待浏览器复核'
 back,complete=back_and_complete[fid]
 flows.append({**item,'audit_ids':audit,'entry_route':entries[fid],'implemented_routes':list(dict.fromkeys(coverage[a]['route'] for a in audit)),'implementation_status':'所列核验项均有implemented_controlled_fixture覆盖记录；这只表示已实现UI样例','expected_back_cancel':back,'expected_completion':complete,'automatic_status':'相关自动检查全部通过；证据范围以具体用例为准','automatic_evidence':matched,'browser_evidence':observations,'overall_status':status,'remaining_verification':remaining[fid]})
linked_ids={a for row in flows for a in row['audit_ids']}
unmapped=sorted(set(coverage)-linked_ids)
aux=[]
for name,label in [('qa-A-busy.json','A准备阶段失焦取消专项'),('qa-flow-index-results.json','107项索引DOM'),('qa-responsive-review-results.json','响应式验收台DOM属性与路由'),('verification-qr.json','二维码独立解码'),('verification-deployment.json','旧内容保护与打包边界')]:
 value=json.loads((execution/name).read_text());items=value.get('checks',value.get('results',[]));count=len(items) if items else 1
 passed=sum(x.get('passed',False) if isinstance(x,dict) else bool(value.get('passed')) for x in items) if items else int(bool(value.get('passed')))
 assertion_count=count
 if name=='qa-A-busy.json':count=1;passed=int(bool(value.get('passed')))
 aux.append({'file':'execution/'+name,'sha256':hashlib.sha256((execution/name).read_bytes()).hexdigest(),'title':label,'passed':passed,'total':count,'assertion_count':assertion_count,'note':'辅助证据单列，不计入25条业务流的浏览器通过数。'+('本文件是一项准备阶段中断测试，含3个断言，不记成3项独立测试。' if name=='qa-A-busy.json' else '')})
cross_raw=(execution/'cross-module-validation.json').read_bytes();cross=json.loads(cross_raw)
cross_evidence={'file':'execution/cross-module-validation.json','sha256':hashlib.sha256(cross_raw).hexdigest(),'method':cross['method'],'counts':cross['counts'],'results':cross['results'],'findings':[{'id':x['id'],'status':x['status']} for x in cross.get('findings',[])],'note':'342个去重URL的自动宿主加载，单独计量；不是342项业务完成或300个状态的人工手测。'}
report={'generated_at':datetime.now(timezone.utc).isoformat(),'status':'root_reviewed_prepublication_evidence','scope':'按已核验原生文档的原编号保留25条业务流；本轮为受控静态UI样例。','authority':str(plan.relative_to(workspace))+' §12','version_directory':'public/fresnica-flow-preview-20261130','claim_boundary':['107个有效核验项已有入口，300个显式场景URL可达宿主；这些数字不代表107/300项已人工逐一浏览器验收。','自动报告使用DOM、受控样例状态和导航记录；没有证明真实密码学、OS认证、相机、RPC、链上签名或提交。','同一用例可以支持多条业务流，不能将下面的关联次数当独立测试数量。','浏览器观察来自主控直接通报或明确标识的协作者转述；未记录截图文件时不虚构截图路径。','所有尚待复核项都是证据缺口；除明确指出的行为外，不自动等同实现缺陷。'],'automated_sources':sources,'automated_record_count':sum(s['total'] for s in sources.values()),'browser_observations':browser,'auxiliary_verification':aux,'flow_count':25,'flows':flows,'effective_ids_not_in_25_main_flow_steps':[{'id':aid,'title':coverage[aid]['title'],'route':coverage[aid]['route'],'status':'仍在107项单项覆盖中；25条主流程并非全部条件页的一一枚举。'} for aid in unmapped],'not_applicable':[{'id':'AS26','reason':'WalletReady未接入原生业务导航'},{'id':'W51','reason':'旧版资产完整详情屏未接入原生业务导航'}]}
report['cross_module_host_loading']=cross_evidence
seven_suites=[{'name':key,'file':source['file'],'passed':source['passed'],'total':source['total']} for key,source in sources.items()]
seven_suites += [{'name':item['title'],'file':item['file'],'passed':item['passed'],'total':item['total']} for item in aux if Path(item['file']).name in ['qa-flow-index-results.json','qa-responsive-review-results.json','verification-deployment.json']]
assert len(seven_suites)==7 and all(item['passed']==item['total'] for item in seven_suites)
report['suite_statistics']={'seven_suites':seven_suites,'seven_suite_passed':sum(item['passed'] for item in seven_suites),'seven_suite_total':sum(item['total'] for item in seven_suites),'additional_checks':[item for item in aux if Path(item['file']).name in ['qa-A-busy.json','verification-qr.json']],'counting_rule':'七套报告按原报告独立检查数量相加；QR3与A中断1另列。342个去重URL属于宿主加载计量，不加入检查数量。'}
sample_meta={
 'BR04':{'entry':'AS06','language':'en','states':['12词备份及进入随机词位验证','12词备份卡片与字号'],'steps':'在响应式台打开AS06，必要时先完成创建进入备份。320状态已点击Verify backup进入验证。'},
 'BR05':{'entry':'W32','language':'zh','states':['收款请求，原有外壳','收款请求，点击既有全屏按钮后的仅手机模式'],'steps':'打开W32，检查长公钥；在同一宽度点击既有全屏按钮。'},
 'BR06':{'entry':'W24','language':'zh','states':['发送资产选择Sheet，后续联系人与付款复核'],'steps':'打开Send的资产选择Sheet；选择Exchange联系人后进入12.5 XLM付款复核。'},
 'BR08':{'entry':'DS09','language':'zh','states':['Orbit交易审阅，Reject之前','Reject之后的请求已取消','Reject之后的请求已取消，gallery侧栏','Reject之后的请求已取消，gallery侧栏'],'steps':'打开DS09预设，先连接Orbit并选择仅此一次；观察交易审阅后Reject，再在同页切换宽度。'}
}
visual_samples=[]
for observation in browser:
 if observation['id'] not in sample_meta:continue
 meta=sample_meta[observation['id']]
 for index,measurement in enumerate(observation['measurements']):
  width=measurement['requested_width'];theme=measurement.get('theme','dark' if observation['id']=='BR08' else 'light');measured=measurement['horizontal_overflow'] is not None
  visual_samples.append({'id':'V'+str(len(visual_samples)+1).zfill(2),'browser_evidence':observation['id'],'source_type':'parent_agent_message','audit_ids':observation['audit_ids'],'state':meta['states'][index],'language':meta['language'],'theme':theme,'requested_width_px':width,'iframe_inner_width_px':measurement['iframe_width'],'document_width_px':measurement['document_width'],'horizontal_overflow_px':measurement['horizontal_overflow'],'geometry_status':'已实测，无横向溢出' if measured else '本状态未测最终尺寸，不据截图宣称无溢出','mode':measurement.get('mode','gallery，侧栏恢复' if measurement.get('gallery_sidebar') else '主控未单独注明模式'),'visual_observation':observation['observation'],'reproduction_entry':'responsive-review.html?width='+str(width)+'&entry='+meta['entry']+'&lang='+meta['language']+'&theme='+theme,'reproduction_steps':meta['steps'],'screenshot_path':None})
visual={'generated_at':report['generated_at'],'browser_observation_count':len(browser),'browser_observations':browser,'scope':'当前新版本已通报的浏览器流程观察与抽样视觉、实际尺寸验收','version_directory':report['version_directory'],'method':'来自主控使用CUA在同源iframe中的直接观察及实际iframe/document读数；本子任务整理记录，没有把jsdom属性检查当作浏览器布局。','source':'主控直接通报的浏览器QA记录；全部BR编号与business-flow-acceptance.json一致。','sample_count':len(visual_samples),'geometry_sample_count':sum(x['horizontal_overflow_px'] is not None for x in visual_samples),'measured_widths_px':sorted(set(x['requested_width_px'] for x in visual_samples if x['horizontal_overflow_px'] is not None)),'samples':visual_samples,'claim_boundary':['这是抽样验收，不是107个核验项或300个场景的逐页人工手测。','全部10条BR业务观察同步登记；BR09领取与BR10挂单成功链不增加9个响应式状态或8个视口几何样本的计数，BR10滚动读数单列。','所有宽度都使用真实iframe像素宽度；未缩放手机截图替代视口测试。','360英文深色备份只有视觉观察；360无溢出的实测证据来自中文深色dApp请求已取消状态。','768和1280仅实测dApp请求已取消状态，并观察到原gallery侧栏恢复。','原通报未给独立截图文件路径，因此记录为null，不构造文件证据。','本记录不证明真实签名、链上提交、系统分享、OS认证或相机权限。'],'related_reports':['execution/qa-responsive-review-results.json','execution/business-flow-acceptance.json','execution/cross-module-validation.json']}
assert visual['sample_count']==9 and visual['geometry_sample_count']==8 and visual['measured_widths_px']==[320,360,390,393,430,768,1280]
(execution/'visual-qa-record.json').write_text(json.dumps(visual,ensure_ascii=False,indent=2)+'\n')
report['visual_qa']={'file':'execution/visual-qa-record.json','browser_observation_count':len(browser),'sample_count':visual['sample_count'],'geometry_sample_count':visual['geometry_sample_count'],'measured_widths_px':visual['measured_widths_px'],'claim':'抽样浏览器观察；非全项人工手测。'}
(execution/'business-flow-acceptance.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
lines=['# Fresnica：25条业务流验收映射（主控复核草案）','','> 本文件是证据映射，不是“25条全部人工手测通过”的声明。', '', '**当前结论：25条原文业务流均已对应到实际UI入口及相关自动检查。四组自动报告合计 '+str(report['automated_record_count'])+' 个记录通过；浏览器仅登记已明确通报的链路与页面状态。** 107条核验项与300条场景链接的宿主存在检查，不等于对这些条目逐项手测。','', '## 证据范围与计数','']
for boundary in report['claim_boundary']:lines.append('- '+boundary)
lines += ['', '| 自动报告 | 通过 / 总数 | 说明 |','| --- | ---: | --- |']
for key,source in sources.items():lines.append('| '+key+' · ['+Path(source['file']).name+']('+Path(source['file']).name+') | '+str(source['passed'])+' / '+str(source['total'])+' | DOM / 受控样例状态；包含共享和宿主检查 |')
lines += ['', '辅助检查单列：']
for item in aux:lines.append('- ['+item['title']+']('+Path(item['file']).name+')：'+str(item['passed'])+' / '+str(item['total'])+'。'+item['note'])
lines += ['', '**七套独立检查合计：** '+str(report['suite_statistics']['seven_suite_passed'])+' / '+str(report['suite_statistics']['seven_suite_total'])+'；包含A、B、C、root、索引、响应式台及打包边界。独立QR解码3项、A准备阶段失焦中断1项另列，不混入同一流程的重复关联。','', '**全量宿主加载：** ['+Path(cross_evidence['file']).name+']('+Path(cross_evidence['file']).name+')记录107项/300个示例对应的'+str(cross_evidence['counts']['unique_urls_loaded'])+'个去重URL。运行错误、缺失资源和重复DOM ID均为0；这是自动加载证据，不是逐状态点击完成。','', '**响应式抽样：** [visual-qa-record.json](visual-qa-record.json)记录9个视觉状态，其中8个有实际几何读数；覆盖320、360、390、393、430、768、1280共7个宽度。360英文深色备份仅作视觉观察；该宽度的无溢出读数来自中文深色dApp取消页。同文件同步登记10条BR浏览器业务观察；BR09领取、BR10挂单成功链及BR10滚动读数单列，不充作新增响应式视口样本。']
lines += ['', '## 已通报的浏览器观察','']
for o in browser:
 lines += ['### '+o['id']+' · '+o['source'],'','- 来源级别：'+o['source_type']+'；状态：'+o['status']+'。','- 页面/主题：'+o['locale_theme']+'。','- 实际观察：'+o['observation'],'- 边界：'+o['limits'],'']
lines += ['## 25条业务流总览','','| 流程 | 核验范围 | 当前证据结论 |','| --- | --- | --- |']
for f in flows:lines.append('| '+f['id']+' '+f['title']+' | '+', '.join(f['audit_ids'])+' | '+f['overall_status']+' |')
lines += ['', '## 逐流程记录','']
for f in flows:
 lines += ['### '+f['id']+' '+f['title'],'','**入口：** `'+f['entry_route']+'`。核验范围：'+', '.join(f['audit_ids'])+'。','','**文档关键步骤：**','']
 for i,step in enumerate(f['document_steps'],1):lines.append(str(i)+'. '+step)
 lines += ['', '**原生条件：** '+f['document_conditions'],'','**返回/取消目标：** '+f['expected_back_cancel'],'','**完成目标：** '+f['expected_completion'],'','**自动证据：** '+f['automatic_status'],'']
 for e in f['automatic_evidence']:lines.append('- '+e['test_id']+' · `'+e['test_name']+'`（['+Path(e['source_file']).name+']('+Path(e['source_file']).name+')）。')
 lines += ['', '**浏览器证据：** '+(', '.join(f['browser_evidence']) if f['browser_evidence'] else '暂无本轮可引用的逐流程人工观察。')+'。','', '**尚待复核：**','']
 lines += ['- '+v for v in f['remaining_verification']];lines.append('')
lines += ['## 主流程外仍单独覆盖的有效项','','25条文档主流程并非全部107项的一一枚举。下面条目保留在coverage与索引中，不因未单列主流程而被遗漏：','']
for item in report['effective_ids_not_in_25_main_flow_steps']:lines.append('- '+item['id']+' '+item['title']+'：`'+item['route']+'`。')
lines += ['', 'AS26与W51明确不适用，不新增占位页。','','## 主控更新方式','','- 响应式几何必须来自实际iframe / document尺寸；仅DOM宽度属性不算视觉通过。','- 新的浏览器链路完成后，追加具体步骤、语言/主题、宽度及观察范围；不要把局部观察扩大为全场景通过。','- 当前输入快照、准确测试名与SHA256保存在同名JSON中。更新自动报告后，可重新运行`python execution/build-business-flow-acceptance.py`重建本草案；最终发布前由主控确认已追加的人工观察。','', '生成时间：'+report['generated_at']+'。']
(execution/'business-flow-acceptance.md').write_text('\n'.join(lines)+'\n')
print({'flows':len(flows),'automatic_records':report['automated_record_count'],'direct_browser_observations':sum(x['source_type']=='parent_agent_message' for x in browser),'reported_browser_observations':sum(x['source_type']!='parent_agent_message' for x in browser),'single_item_only':unmapped})
