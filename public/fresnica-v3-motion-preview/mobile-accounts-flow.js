/* Fresnica Accounts UI routes: page information and transition previews only.
   Never create/import/delete accounts or process recovery phrases or private keys. */
(() => {
  const routes = new Set(["accounts","account-details","account-sort","add-account",
    "account-backup","account-backup-verify","account-created","account-security",
    "account-name","account-congratulations",
    "account-import","account-import-full","account-import-phrase","account-import-secret",
    "account-hd","account-watch-only","account-recovery"]);
  const query = new URLSearchParams(location.search);
  const page = query.get("view")==="account-review" ? "accounts" :
    ["account-create","account-backup-pending"].includes(query.get("view")) ? "account-backup" : query.get("view");
  if (!routes.has(page)) return;
  window.FresnicaAccountsFlowActive = true;
  const phone = document.querySelector(".settings-detail-phone");
  const state = window.FresnicaPreviewState;
  if (!phone || !state) return;
  phone.classList.add("accounts-flow-phone");
  if(["add-account","account-backup","account-backup-verify","account-created",
      "account-security","account-name","account-congratulations",
      "account-import","account-import-full","account-import-phrase","account-import-secret",
      "account-hd","account-watch-only"].includes(page)) phone.classList.add("accounts-setup-phone");
  if(page==="account-backup"||page==="account-backup-verify") phone.classList.add("accounts-backup-phone");
  const content = phone.querySelector("#settings-detail-content");
  const heading = phone.querySelector("#settings-detail-title");
  const back = phone.querySelector(".secondary-back");
  const headerActions = phone.querySelector(".secondary-header-end");
  const overlay = phone.querySelector(".settings-detail-sheet-overlay");
  const sheetTitle = phone.querySelector("#settings-detail-dialog-title");
  const sheetBody = phone.querySelector("#settings-detail-dialog-body");
  const closeButton = phone.querySelector(".settings-detail-sheet-close");
  const toast = phone.querySelector(".settings-detail-toast");
  const fromHome = query.get("from")==="home";
  const selectedId = query.get("account") || "";
  const previewOutcome = query.get("preview") || "";
  const wordCount = query.get("words")==="24" ? 24 : 12;
  const securityChoice = query.get("security")==="passphrase" ? "passphrase" : "biometric";
  // Public-only address fixture; the preview does not generate or retain a signer.
  const createdPreviewAddress = "GAJTQXMCU7GPCFR3MCC2VT7UDE7GHCFN2L3RYQLGROYNL6Q7IRUY53IV";
  // Non-BIP39 labels used only for UI preview; no wallet keys are generated.
  const demoWordSets = [
    [
      "sample01","layout02","demo03","horizon04","orbit05","shield06",
      "test07","scene08","point09","blue10","entry11","pulse12",
      "sky13","focus14","leaf15","stone16","soft17","value18",
      "key19","signal20","start21","group22","read23","light24"
    ],
    [
      "forest01","harbor02","copper03","meadow04","solar05","canvas06",
      "marble07","bridge08","violet09","lunar10","maple11","breeze12",
      "garden13","comet14","silver15","pebble16","ribbon17","amber18",
      "planet19","delta20","coral21","echo22","summit23","glow24"
    ],
    [
      "frost01","canyon02","crystal03","dawn04","rocket05","cloud06",
      "velvet07","stream08","willow09","paper10","lagoon11","spark12",
      "prism13","seaside14","feather15","acorn16","trail17","floral18",
      "mist19","aurora20","grove21","coast22","moss23","whisper24"
    ]
  ];
  const requestedWordSet = Number(query.get("set"));
  let wordSet = Number.isInteger(requestedWordSet) && requestedWordSet>=0 &&
    requestedWordSet<demoWordSets.length ? requestedWordSet : 0;
  let demoWords = demoWordSets[wordSet];
  const locale = () => {
    try {return localStorage.getItem("fresnica-gallery-language")==="zh" ? "zh" : "en";}
    catch(_){return "en";}
  };
  const tr = (en,cn) => locale()==="zh" ? cn : en;
  const esc = value => String(value).replace(/[&<>"']/g,ch=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[ch]));
  const icon = (path) => '<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
  const marks = {
    wallet:'<rect x="3" y="6" width="18" height="15" rx="2"/><path d="M3 10h18M16 15h2"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    phrase:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    secret:'<circle cx="9" cy="9" r="5"/><path d="m12.5 12.5 9 9M17 17l2-2"/>',
    hd:'<circle cx="6" cy="5" r="2"/><circle cx="18" cy="5" r="2"/><circle cx="12" cy="19" r="2"/><path d="M8 6.5 11 17M16 6.5 13 17M8 5h8"/>',
    eye:'<path d="M2 12s3-6 10-6 10 6 10 6-3 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    chevron:'<path d="m9 18 6-6-6-6"/>',
    pencil:'<path d="m4 20 4-.9L19 8a2 2 0 0 0-3-3L5 16Z"/>',
    shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
    trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
    hide:'<path d="M3 3l18 18M10 6.2A12 12 0 0 1 12 6c6 0 10 6 10 6a14 14 0 0 1-3.2 3.6M6.5 6.6C3.7 8.4 2 12 2 12s3.5 6 10 6a12 12 0 0 0 4-.7"/>',
    copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    refresh:'<path d="M20 11a8 8 0 1 0-2.1 6.4"/><path d="M20 4v7h-7"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
  };
  const titles = {
    accounts:["Accounts","账户"],"account-details":["Account details","账户详情"],
    "account-sort":["Reorder accounts","排列账户"],"add-account":["Add account","添加账户"],
    "account-backup":["Back up recovery phrase","备份助记词"],
    "account-backup-verify":["Verify recovery phrase","验证助记词"],
    "account-created":["Account created","创建成功"],
    "account-security":["Security setup","安全验证"],
    "account-name":["Name account","设置账户名称"],
    "account-congratulations":["Congratulations","恭喜"],
    "account-import":["Import account","导入账户"],
    "account-import-full":["Full access","完全访问"],
    "account-import-phrase":["Import recovery phrase","导入助记词"],
    "account-import-secret":["Import secret key","导入私钥"],
    "account-hd":["Derive HD account","HD 派生账户"],
    "account-watch-only":["Watch-only account","只读账户"],
    "account-recovery":["View keys","查看密钥"]
  };
  const accounts = state.accounts();
  const account = accounts.find(a=>a.id===selectedId) || accounts.find(a=>!a.hidden) || accounts[0];
  let previewHidden = Boolean(account?.hidden); // page-only switch; never persisted
  const canPreviewHide = () => previewHidden || accounts.filter(a=>!a.hidden).length + Number(Boolean(account?.hidden)) > 1;
  let displayAccounts = accounts.map(a=>({...a})); // visual sort only
  let openedBy = null;
  let initialDialogMarkup = "";
  let verifiedOrder = [];
  let verificationError = false;
  const linkFor = (view,options={}) => {
    const args = new URLSearchParams({view});
    if (fromHome) args.set("from","home");
    if (wordCount===24 && ["account-backup","account-backup-verify","account-created",
        "account-security","account-name","account-congratulations"].includes(view) && options.words===undefined) {
      args.set("words","24");
    }
    if(wordSet && ["account-backup","account-backup-verify"].includes(view) && options.set===undefined) {
      args.set("set",String(wordSet));
    }
    for (const [key,value] of Object.entries(options)) if (value!==undefined && value!==null) args.set(key,String(value));
    return "./mobile-settings-detail.html?"+args.toString();
  };
  const currentLink = linkFor("accounts");
  const section = (en,cn,body) =>
    '<h2 class="settings-detail-section-title">'+esc(tr(en,cn))+'</h2>'+
    '<section class="settings-detail-card">'+body+'</section>';
  const note = (en,cn) => '<p class="settings-detail-note">'+esc(tr(en,cn))+'</p>';
  const avatar = type => '<span class="accounts-avatar">'+icon(marks[type==="watch-only"?"eye":"wallet"])+'</span>';
  const chevron = '<svg class="accounts-row-chevron" viewBox="0 0 24 24" aria-hidden="true">'+marks.chevron+'</svg>';
  const tag = (en,cn) => '<span class="accounts-tag">'+esc(tr(en,cn))+'</span>';
  const accessTag = a => a.type==="watch-only" ? tag("Watch-only","只读账户") : tag("Full access","完全访问");
  const pair = (en,cn,value) => '<div class="accounts-pair"><span class="accounts-pair-label">'+
    esc(tr(en,cn))+'</span><strong class="accounts-pair-value">'+esc(value)+'</strong></div>';
  const row = (en,cn,mark,url,detail) =>
    '<a class="accounts-choice" href="'+esc(url)+'"><span class="settings-detail-row-icon">'+
    icon(marks[mark]||marks.wallet)+'</span><span class="accounts-choice-info"><b>'+
    esc(tr(en,cn))+'</b>'+(detail?'<small>'+esc(tr(detail[0],detail[1]))+'</small>':"")+
    '</span>'+chevron+'</a>';
  const buttonRow = (en,cn,mark,actionName,description,disabled=false) =>
    '<button type="button" class="settings-detail-row" data-account-action="'+esc(actionName)+'"'+
    (disabled?' disabled aria-disabled="true"':'')+'>'+
    '<span class="settings-detail-row-icon">'+icon(marks[mark]||marks.wallet)+'</span>'+
    '<span class="settings-detail-row-copy"><b>'+esc(tr(en,cn))+'</b>'+
    (description?'<small>'+esc(tr(description[0],description[1]))+'</small>':"")+
    '</span><svg class="settings-detail-chevron" viewBox="0 0 24 24" aria-hidden="true">'+marks.chevron+'</svg></button>';
  const displayAddress = a => a.address==="—" ? tr("Example account","示例账户") : a.address;
  const listRow = (a,sorting,index,total) => {
    const info='<span class="accounts-row-info"><span class="accounts-row-heading">'+
      '<span class="accounts-row-name">'+esc(a.name)+'</span>'+accessTag(a)+'</span>'+
      '<span class="accounts-row-subtitle">'+esc(displayAddress(a))+'</span>'+
      (a.hidden?'<span class="accounts-row-tags">'+tag("Hidden","已隐藏")+'</span>':"")+'</span>';
    if (sorting) {
      return '<div class="accounts-row">'+avatar(a.type)+info+
        '<span class="accounts-sort-control"><button type="button" data-visual-move="up" data-id="'+esc(a.id)+
        '" aria-label="'+esc(tr("Move up","上移"))+'" '+(index===0?'disabled':'')+'>↑</button>'+
        '<button type="button" data-visual-move="down" data-id="'+esc(a.id)+
        '" aria-label="'+esc(tr("Move down","下移"))+'" '+(index===total-1?'disabled':'')+'>↓</button></span></div>';
    }
    return '<a class="accounts-row" href="'+esc(linkFor("account-details",{account:a.id}))+'">'+
      avatar(a.type)+info+chevron+'</a>';
  };
  const fields = items => '<div class="accounts-field-demo">'+items.map(item => {
    const example=esc(tr(item.example||"",item.exampleZh||item.example||""));
    const control=item.multiline
      ? '<textarea rows="3" disabled aria-disabled="true" autocomplete="off" spellcheck="false" placeholder="'+example+'"></textarea>'
      : '<input type="'+(item.sensitive?"password":"text")+'" disabled aria-disabled="true" autocomplete="off" '+
        (item.value===undefined?'placeholder="'+example+'"':'value="'+esc(item.value)+'"')+'>';
    return '<div class="settings-detail-field"><label>'+esc(tr(item.en,item.zh))+'</label>'+control+'</div>';
  }).join("")+'</div>';
  const errorPreview = view => query.get("error")==="invalid" ?
    '<div class="accounts-flow-alert accounts-preview-failure" role="alert"><b>'+
      esc(tr("Unable to add account","添加账户失败"))+'</b>'+
      esc(tr("Check the account details and try again. Existing accounts are unchanged.",
        "请检查账户信息后重试，现有账户不会受到影响。"))+'</div>'+
      backLink("Retry","重试",view) : "";
  const actionLink = (en,cn,target,extra={}) =>
    '<a class="settings-detail-cta" href="'+esc(linkFor(target,extra))+'">'+esc(tr(en,cn))+'</a>';
  const backLink = (en,cn,target,extra={}) =>
    '<a class="settings-detail-cta is-muted" href="'+esc(linkFor(target,extra))+'">'+esc(tr(en,cn))+'</a>';
  // Mirrors the public Mobile passphrase guidance for visual gating; never stores credentials.
  const assessPreviewPassphrase = value => {
    const text=value.toLowerCase().replace(/[\p{White_Space}\uFEFF]/gu,"");
    const chars=Array.from(text);
    const withoutAffixes=text.replace(/^[\p{N}\p{P}\p{S}]+|[\p{N}\p{P}\p{S}]+$/gu,"");
    const common=["password","password123","password123!","letmein","qwerty",
      "qwerty123","changeme","iloveyou","admin","welcome","correcthorsebatterystaple"];
    const sequences=["abcdefghijklmnopqrstuvwxyz","zyxwvutsrqponmlkjihgfedcba",
      "qwertyuiopasdfghjklzxcvbnm","mnbvcxzlkjhgfdsapoiuytrewq"];
    let repeated=false;
    for(let width=1;width<=chars.length/2;width++){
      if(chars.length%width===0&&chars.every((c,i)=>c===chars[i%width])){
        repeated=true;break;
      }
    }
    return {length:Array.from(value).length,weak:!value||chars.length<2||
      /^\p{N}+$/u.test(text)||common.includes(text)||common.includes(withoutAffixes)||
      repeated||(text.length>=4&&sequences.some(x=>x.includes(text)))};
  };
  const render = () => {
    const title=titles[page];
    heading.textContent=tr(title[0],title[1]);
    document.title="Fresnica — "+heading.textContent;
    if(page==="accounts") back.href="./mobile-settings.html";
    else if(page==="account-details"||page==="account-sort") back.href=currentLink;
    else if(page==="add-account") back.href=fromHome?"./mobile-demo-1-1.html":currentLink;
    else if(page==="account-recovery") back.href=linkFor("account-details",{account:account.id});
    else if(page==="account-import-full"||page==="account-watch-only") back.href=linkFor("account-import");
    else if(page==="account-import-phrase"||page==="account-import-secret") back.href=linkFor("account-import-full");
    else if(page==="account-backup-verify") back.href=linkFor("account-backup");
    else if(page==="account-created") back.href=linkFor("account-backup-verify");
    else if(page==="account-security") back.href=linkFor("account-created");
    else if(page==="account-name") back.href=linkFor("account-security",{security:securityChoice});
    else if(page==="account-congratulations") back.href=linkFor("account-name",{
      security:securityChoice,name:(query.get("name")||"").slice(0,36)});
    else back.href=linkFor("add-account");
    back.hidden=false;
    back.setAttribute("aria-label",tr("Back","返回"));
    headerActions.replaceChildren();
    if(page==="accounts"){
      const edit=document.createElement("a");
      edit.className="accounts-top-action";
      edit.href=linkFor("account-sort");
      edit.textContent=tr("Reorder","排序");
      edit.setAttribute("aria-label",tr("Reorder account list","排列账户"));
      headerActions.appendChild(edit);
    }
    let html="";
    switch(page){
      case "accounts": {
        const visible=accounts.filter(a=>!a.hidden);
        const hidden=accounts.filter(a=>a.hidden);
        html=section("YOUR ACCOUNTS","我的账户",
          visible.length?visible.map((a,i)=>listRow(a,false,i,visible.length)).join(""):
          '<div class="settings-detail-empty">'+esc(tr("No accounts","暂无账户"))+'</div>')+
          (hidden.length?section("HIDDEN","已隐藏",hidden.map((a,i)=>listRow(a,false,i,hidden.length)).join("")):"")+
          actionLink("Add account","添加账户","add-account");
        if(["created","phrase","secret","watch","hd"].includes(previewOutcome)) {
          const chosenName=previewOutcome==="created"?(query.get("name")||"").trim().slice(0,36):"";
          html='<div class="accounts-flow-alert accounts-preview-result" role="status"><b>'+
            esc(tr("Completed","已完成"))+'</b>'+
            (chosenName?'<div class="accounts-preview-created-name">'+
              esc(tr("Account name: ","账户名称：")+chosenName)+'</div>':"")+
            '</div>'+html;
        }
        break;
      }
      case "account-sort": {
        html=section("ACCOUNT ORDER","账户顺序",
          '<div data-accounts-sort-preview>'+displayAccounts.map((a,i)=>listRow(a,true,i,displayAccounts.length)).join("")+'</div>')+
          backLink("Done","完成","accounts");
        break;
      }
      case "account-details": {
        if(!account){html=section("ACCOUNT","账户",'<div class="settings-detail-empty">'+esc(tr("Account not available","账户不可用"))+'</div>');break;}
        html='<div class="accounts-hero">'+avatar(account.type)+
          '<div class="accounts-hero-heading"><div class="accounts-hero-name-row"><h2>'+esc(account.name)+'</h2>'+
          '<button type="button" class="accounts-rename-button" data-account-action="rename" '+
          'aria-label="'+esc(tr("Rename account","修改账户名称"))+'" title="'+esc(tr("Rename account","修改账户名称"))+'">'+
          icon(marks.pencil)+'</button></div>'+accessTag(account)+'</div></div>'+
          section("ACCOUNT INFORMATION","账户信息",
            '<div class="accounts-address-row">'+
              '<span class="accounts-pair-label">'+esc(tr("Address","地址"))+'</span>'+
              '<span class="accounts-address-value">'+esc(displayAddress(account))+'</span>'+
              '<button type="button" class="accounts-copy-button" data-account-action="copy" '+
                'aria-label="'+esc(tr("Copy address","复制地址"))+'" title="'+esc(tr("Copy address","复制地址"))+'" '+
                (account.address==="—"?'disabled aria-disabled="true"':"")+'>'+
                icon(marks.copy)+'</button></div>')+
          section("MANAGE","管理",
            (account.type==="watch-only"?"":row("View keys","查看密钥","shield",
              linkFor("account-recovery",{account:account.id})))+
            '<div class="settings-detail-row accounts-visibility-row">'+
              '<span class="settings-detail-row-icon">'+icon(marks.hide)+'</span>'+
              '<span class="settings-detail-row-copy"><b>'+esc(tr("Hide account","隐藏账户"))+'</b>'+
              (!canPreviewHide()?
                '<small>'+esc(tr("Keep at least one visible account","至少保留一个可见账户"))+'</small>':"")+
              '</span><button type="button" role="switch" class="accounts-visibility-switch" '+
              'data-account-action="toggle-visibility" aria-label="'+esc(tr("Hide account","隐藏账户"))+'" '+
              'aria-checked="'+String(previewHidden)+'" '+
              (!canPreviewHide()?'disabled aria-disabled="true"':"")+
              '></button></div>'+
            buttonRow("Remove from Fresnica","从 Fresnica 中移除","trash","remove",
              null,!account.hidden&&accounts.filter(a=>!a.hidden).length<=1));
        break;
      }
      case "add-account": {
        html=section("ADD ACCOUNT","添加方式",
          row("Create account","创建账户","plus",linkFor("account-backup"))+
          row("Import account","导入账户","wallet",linkFor("account-import")));
        break;
      }
      case "account-import": {
        html=section("ACCESS LEVEL","访问权限",
          row("Full access","完全访问","shield",linkFor("account-import-full"))+
          row("Watch-only","只读","eye",linkFor("account-watch-only")));
        break;
      }
      case "account-import-full": {
        html=section("IMPORT METHOD","导入方式",
          row("Import secret key","导入私钥","secret",linkFor("account-import-secret"))+
          row("Import recovery phrase","导入助记词","phrase",linkFor("account-import-phrase")));
        break;
      }
      case "account-backup": {
        html='<p class="accounts-backup-guidance">'+
          esc(tr("Write these words down in order and store them offline. Fresnica does not persist this plaintext phrase.",
            "按顺序抄写这些单词并离线保存。Fresnica 不会持久化这份明文助记词。"))+'</p>'+
          section("RECOVERY PHRASE","助记词",
          '<div class="accounts-phrase-length"><span>'+esc(tr("Phrase length","助记词长度"))+'</span>'+
            '<nav class="accounts-phrase-switch" aria-label="'+esc(tr("Choose phrase length","选择助记词长度"))+'">'+
              [12,24].map(count=>
                '<a class="accounts-phrase-option'+(wordCount===count?' is-selected':'')+'" href="'+
                  esc(linkFor("account-backup",{words:count}))+'"'+
                  (wordCount===count?' aria-current="page"':'')+'>'+
                  esc(tr(count+" words",count+" 词"))+'</a>').join("")+'</nav></div>'+
          '<div class="accounts-backup-words" aria-label="'+esc(tr("Recovery phrase","助记词"))+'">'+
            demoWords.slice(0,wordCount).map((word,i)=>
              '<span class="accounts-backup-word"><small>'+String(i+1).padStart(2,"0")+'</small><b>'+
                esc(word)+'</b></span>').join("")+
          '</div>'+
          '<div class="accounts-backup-refresh"><button type="button" class="accounts-backup-regenerate" '+
            'data-backup-regenerate>'+icon(marks.refresh)+
            '<span>'+esc(tr("Generate another phrase","换一组助记词"))+'</span></button></div>')+
          note("After saving the phrase offline, verify all words in order before Fresnica marks the backup complete.",
            "离线保存助记词后，请按原顺序验证全部单词，验证通过后 Fresnica 才会将备份标记为完成。")+
          '<label class="accounts-backup-confirm"><input type="checkbox" data-backup-confirm autocomplete="off">'+
            '<span>'+esc(tr("I have safely backed up my recovery phrase","我已安全备份助记词"))+'</span></label>'+
          '<button type="button" class="settings-detail-cta" data-backup-next disabled>'+
            esc(tr("Verify backup","验证备份"))+'</button>';
        break;
      }
      case "account-backup-verify": {
        const sampleWords=demoWords.slice(0,wordCount);
        const shuffledIndexes=Array.from({length:wordCount},(_,i)=>(i*7+3)%wordCount);
        html=note("Select all words in the original order using your offline backup. The complete phrase is not shown in order during verification. Tap a filled position to correct it.",
          "请根据离线备份，按原顺序选择全部单词。验证时不会按原顺序显示完整助记词；点击已填位置可修改。")+
          section("RECOVERY PHRASE ORDER","助记词顺序",
            '<div class="accounts-verify-heading"><span data-verify-progress aria-live="polite">0 / '+wordCount+'</span>'+
              '<span class="accounts-verify-tools">'+
                '<button type="button" data-verify-undo disabled>'+esc(tr("Undo","撤销"))+'</button>'+
                '<button type="button" data-verify-reset disabled>'+esc(tr("Reset","重置"))+'</button>'+
              '</span></div>'+
            '<div class="accounts-verify-slots" role="group" aria-label="'+
              esc(tr("Phrase word positions","助记词填入位置"))+'">'+
              sampleWords.map((_,i)=>
                '<button type="button" class="accounts-verify-slot" data-verify-slot="'+i+'" disabled>'+
                  '<small>'+String(i+1).padStart(2,"0")+'</small>'+
                  '<b class="accounts-verify-slot-value">—</b></button>').join("")+
            '</div>')+
          section("WORD BANK","待选单词",
            '<div class="accounts-verify-bank" role="group" aria-label="'+
              esc(tr("Choose the next word","选择下一个单词"))+'">'+
              shuffledIndexes.map(index=>
                '<button type="button" data-verify-word="'+index+'" class="accounts-verify-word">'+
                  esc(sampleWords[index])+'</button>').join("")+'</div>')+
          '<p class="accounts-verify-error" role="alert" data-verify-error hidden>'+
            esc(tr("One or more words are out of order. Check your selection and try again.",
              "一个或多个单词的顺序不正确。请检查后重试。"))+'</p>'+
          '<button type="button" class="settings-detail-cta" data-verify-confirm disabled>'+
            esc(tr("Verify recovery phrase","验证助记词"))+'</button>';
        break;
      }
      case "account-created": {
        html='<div class="accounts-created-hero" role="status">'+
            '<span class="accounts-created-icon" aria-hidden="true">'+icon(marks.check)+'</span>'+
            '<h2>'+esc(tr("Account created successfully","账户创建成功"))+'</h2></div>'+
          '<section class="accounts-created-address-card" aria-label="'+esc(tr("Account address","账户地址"))+'">'+
            '<div class="accounts-created-address-header"><span>'+
              esc(tr("Account address","账户地址"))+'</span>'+
              '<button type="button" class="accounts-created-copy" data-copy-created-address '+
                'aria-label="'+esc(tr("Copy account address","复制账户地址"))+'" '+
                'title="'+esc(tr("Copy account address","复制账户地址"))+'">'+icon(marks.copy)+'</button></div>'+
            '<code class="accounts-created-address" translate="no">'+esc(createdPreviewAddress)+'</code></section>'+
          actionLink("Next","下一步","account-security");
        break;
      }
      case "account-security": {
        const options=[
          {value:"biometric",icon:"shield",en:"Biometrics + app passphrase",zh:"生物识别 + 应用口令",
            detailEn:"Biometric unlock with passphrase fallback",detailZh:"生物识别解锁，口令备用"},
          {value:"passphrase",icon:"lock",en:"App passphrase only",zh:"仅应用口令",
            detailEn:"Use your app passphrase to unlock",detailZh:"使用应用口令解锁"}
        ];
        html=section("UNLOCK METHOD","解锁方式",
          '<div class="accounts-security-options" role="radiogroup" aria-label="'+
            esc(tr("Unlock method","解锁方式"))+'">'+
            options.map(option=>
              '<label class="accounts-security-choice"><input type="radio" name="account-unlock-method" value="'+
                option.value+'"'+(securityChoice===option.value?' checked':'')+'>'+
                '<span class="accounts-security-choice-icon">'+icon(marks[option.icon])+'</span>'+
                '<span class="accounts-security-choice-copy"><b>'+esc(tr(option.en,option.zh))+'</b>'+
                '<small>'+esc(tr(option.detailEn,option.detailZh))+'</small></span></label>').join("")+
          '</div>')+
          section("APP PASSPHRASE","应用口令",
            '<div class="accounts-security-form">'+
              '<div class="settings-detail-field"><label for="accounts-app-passphrase">'+
                esc(tr("Set app passphrase","设置应用口令"))+'</label>'+
                '<input id="accounts-app-passphrase" type="password" data-app-passphrase '+
                  'autocomplete="new-password" spellcheck="false" '+
                  'placeholder="'+esc(tr("15 or more characters recommended","建议至少 15 个字符"))+'"></div>'+
              '<div class="settings-detail-field"><label for="accounts-app-passphrase-confirm">'+
                esc(tr("Confirm app passphrase","确认应用口令"))+'</label>'+
                '<input id="accounts-app-passphrase-confirm" type="password" data-confirm-passphrase '+
                  'autocomplete="new-password" spellcheck="false" '+
                  'placeholder="'+esc(tr("Enter it again","再次输入应用口令"))+'"></div>'+
              '<p class="accounts-passphrase-hint" data-passphrase-hint></p>'+
              '<label class="accounts-short-risk" data-short-risk-wrap hidden>'+
                '<input type="checkbox" data-short-risk><span>'+
                  esc(tr("I understand the risk of using a short passphrase",
                    "我了解使用较短口令的风险"))+'</span></label>'+
              '<p class="accounts-passphrase-error" role="alert" data-passphrase-error hidden></p>'+
              '<button type="button" class="settings-detail-cta" data-security-next disabled>'+
                esc(tr("Next","下一步"))+'</button></div>');
        break;
      }
      case "account-name": {
        const name=(query.get("name")||"").slice(0,36);
        html=section("ACCOUNT NAME","账户名称",
          '<form class="accounts-name-form" data-account-name-form autocomplete="off">'+
            '<div class="settings-detail-field"><label for="accounts-created-name">'+
              esc(tr("Account name","账户名称"))+'</label>'+
              '<input id="accounts-created-name" name="name" data-account-name type="text" '+
                'maxlength="36" required autocomplete="off" value="'+esc(name)+'" '+
                'placeholder="'+esc(tr("My wallet","我的钱包"))+'"></div>'+
            '<p class="accounts-passphrase-error" role="alert" data-account-name-error hidden></p>'+
            '<button type="submit" class="settings-detail-cta" data-account-name-next disabled>'+
              esc(tr("Next","下一步"))+'</button></form>');
        break;
      }
      case "account-congratulations": {
        const name=(query.get("name")||"").trim().slice(0,36);
        html='<div class="accounts-congratulations">'+
            '<span class="accounts-created-icon" aria-hidden="true">'+icon(marks.check)+'</span>'+
            '<h2>'+esc(tr("Congratulations!","恭喜！"))+'</h2>'+
            '<p>'+esc(tr("Your account has been created successfully.","账户创建成功"))+'</p>'+
            (name?'<strong>'+esc(name)+'</strong>':"")+
          '</div>'+
          '<a class="settings-detail-cta" href="./mobile-demo-1-1.html">'+
            esc(tr("Go to wallet","进入钱包"))+'</a>';
        break;
      }
      case "account-import-phrase": {
        html=section("ACCOUNT INFORMATION","账户信息",
          fields([
            {en:"Account name (optional)",zh:"账户名称（选填）",example:"Imported account",exampleZh:"导入账户"},
            {en:"Recovery phrase",zh:"助记词",example:"Native app only",exampleZh:"仅原生 App",multiline:true}
          ]))+
          section("ADVANCED OPTIONS","高级选项",
            fields([
              {en:"Derivation index",zh:"派生索引",value:"0"},
              {en:"Mnemonic passphrase (optional)",zh:"助记词附加口令（选填）",
                example:"Native app only",exampleZh:"仅原生 App",sensitive:true},
              {en:"Mnemonic language (optional)",zh:"助记词语言（选填）",
                example:"For example: english",exampleZh:"例如：english"}
            ]))+
          errorPreview("account-import-phrase")+
          actionLink("Import account","导入账户","accounts",{preview:"phrase"});
        break;
      }
      case "account-import-secret": {
        html=section("ACCOUNT INFORMATION","账户信息",
          fields([
            {en:"Account name (optional)",zh:"账户名称（选填）",example:"Imported account",exampleZh:"导入账户"},
            {en:"Stellar secret key (S...)",zh:"Stellar 私钥（S...）",sensitive:true,
              example:"Native app only",exampleZh:"仅原生 App"}
          ]))+
          errorPreview("account-import-secret")+
          actionLink("Import account","导入账户","accounts",{preview:"secret"});
        break;
      }
      case "account-hd": {
        html=section("HD DERIVATION","HD 派生账户",
          fields([{en:"Account name (optional)",zh:"账户名称（选填）",example:"Additional account",exampleZh:"附加账户"}])+
          '<div class="accounts-field-demo">'+
            '<div class="settings-detail-field"><label>'+esc(tr("Eligible backed-up source","符合条件的已备份来源"))+
              '</label><select disabled aria-disabled="true"><option>'+esc(tr("Native app signer","原生 App 签名者"))+'</option></select></div>'+
            '<div class="settings-detail-field"><label>'+esc(tr("Account index","账户索引"))+
              '</label><input type="text" disabled aria-disabled="true" value="1"></div></div>'+
          pair("SEP-5 path","SEP-5 路径","m/44'/148'/1'"))+
          note("The native app requires an eligible backed-up mnemonic source.",
            "原生 App 需要符合条件且已备份的助记词来源。")+
          actionLink("Derive account","派生账户","accounts",{preview:"hd"});
        break;
      }
      case "account-watch-only": {
        html=section("ACCOUNT INFORMATION","账户信息",
          fields([
            {en:"Account name (optional)",zh:"账户名称（选填）",example:"Watch account",exampleZh:"只读账户"},
            {en:"G / C public address",zh:"G / C 公开地址",example:"G… / C…"}
          ]))+
          errorPreview("account-watch-only")+
          note("Watch-only accounts can view activity but cannot sign transactions.",
            "只读账户可以查看资产与记录，但无法签名交易。")+
          actionLink("Add watch-only account","添加只读账户","accounts",{preview:"watch"});
        break;
      }
      case "account-recovery": {
        html=section("VIEW KEYS","查看密钥",
          '<div class="accounts-field-demo">'+
          '<div class="accounts-flow-alert"><b>'+
          esc(tr("Protected action","受保护操作"))+'</b>'+
          esc(tr("A native wallet requires re-authentication before displaying recovery material.",
            "原生钱包必须重新认证，才能展示恢复材料。"))+'</div>'+
          '<div class="settings-detail-field"><label>'+esc(tr("Current app passphrase","当前应用口令"))+
          '</label><input type="password" disabled aria-disabled="true"></div></div>');
        break;
      }
    }
    content.innerHTML=html;
    if(page==="account-backup-verify") updatePhraseVerification();
    if(page==="account-security") updateSecurityReadiness();
    if(page==="account-name") updateNameReadiness();
  };
  const updateSecurityReadiness = (passwordChanged=false) => {
    if(page!=="account-security")return;
    const password=content.querySelector("[data-app-passphrase]");
    const confirmation=content.querySelector("[data-confirm-passphrase]");
    const riskWrap=content.querySelector("[data-short-risk-wrap]");
    const risk=content.querySelector("[data-short-risk]");
    const hint=content.querySelector("[data-passphrase-hint]");
    const error=content.querySelector("[data-passphrase-error]");
    const next=content.querySelector("[data-security-next]");
    if(!password||!confirmation||!risk||!next)return;
    if(passwordChanged)risk.checked=false;
    const assessment=assessPreviewPassphrase(password.value);
    riskWrap.hidden=assessment.length===0||assessment.length>=15||assessment.weak;
    hint.textContent=assessment.length===0?
      tr("15 or more characters recommended","建议使用至少 15 个字符的应用口令"):
      assessment.weak?
        tr("Choose a less predictable passphrase","请使用更难猜测的应用口令"):
        assessment.length<15?
          tr("A shorter passphrase requires risk acknowledgement","较短的口令需要确认风险"):
          tr("Passphrase length meets the recommendation","口令长度符合建议");
    const mismatch=!!confirmation.value&&password.value!==confirmation.value;
    error.hidden=!mismatch;
    if(mismatch)error.textContent=tr("Passphrases do not match","两次输入的口令不一致");
    next.disabled=assessment.weak||(assessment.length<15&&!risk.checked)||
      !confirmation.value||password.value!==confirmation.value;
  };
  const updateNameReadiness = () => {
    if(page!=="account-name")return;
    const name=content.querySelector("[data-account-name]");
    const next=content.querySelector("[data-account-name-next]");
    if(name&&next)next.disabled=!name.value.trim();
  };
  const updatePhraseVerification = () => {
    if(page!=="account-backup-verify")return;
    const sampleWords=demoWords.slice(0,wordCount);
    content.querySelectorAll("[data-verify-slot]").forEach((slot,i)=>{
      const selectedIndex=verifiedOrder[i];
      const filled=selectedIndex!==undefined;
      slot.disabled=!filled;
      slot.classList.toggle("is-filled",filled);
      slot.querySelector(".accounts-verify-slot-value").textContent=filled?sampleWords[selectedIndex]:"—";
      slot.setAttribute("aria-label",tr("Position "+(i+1),"第 "+(i+1)+" 位")+
        (filled?": "+sampleWords[selectedIndex]:""));
    });
    content.querySelectorAll("[data-verify-word]").forEach(button=>{
      const used=verifiedOrder.includes(Number(button.dataset.verifyWord));
      button.disabled=used||verifiedOrder.length===wordCount;
      button.classList.toggle("is-used",used);
    });
    const progress=content.querySelector("[data-verify-progress]");
    if(progress)progress.textContent=verifiedOrder.length+" / "+wordCount;
    const undo=content.querySelector("[data-verify-undo]");
    if(undo)undo.disabled=verifiedOrder.length===0;
    const reset=content.querySelector("[data-verify-reset]");
    if(reset)reset.disabled=verifiedOrder.length===0;
    const confirm=content.querySelector("[data-verify-confirm]");
    if(confirm)confirm.disabled=verifiedOrder.length!==wordCount;
    const error=content.querySelector("[data-verify-error]");
    if(error)error.hidden=!verificationError;
  };
  const openSheet = (en,cn,body,source) => {
    openedBy=source||document.activeElement;
    sheetTitle.textContent=tr(en,cn);
    initialDialogMarkup=body;
    sheetBody.innerHTML=body;
    overlay.hidden=false;
    (sheetBody.querySelector("input:not([disabled])")||sheetBody.querySelector("button")||closeButton).focus();
  };
  const closeSheet = () => {
    overlay.hidden=true;
    sheetBody.replaceChildren();
    if(openedBy?.isConnected)openedBy.focus();
    openedBy=null;
  };
  const sheetButtons = () => '<div class="settings-detail-dialog-actions">'+
    '<button type="button" data-dialog-close class="secondary">'+esc(tr("Cancel","取消"))+'</button>'+
    '<button type="button" data-dialog-preview>'+esc(tr("Confirm","确认"))+'</button></div>';
  content.addEventListener("input",event=>{
    if(page==="account-security"&&event.target.matches("[data-app-passphrase]")){
      updateSecurityReadiness(true);return;
    }
    if(page==="account-security"&&event.target.matches("[data-confirm-passphrase]")){
      updateSecurityReadiness();return;
    }
    if(page==="account-name"&&event.target.matches("[data-account-name]")){
      event.target.setCustomValidity("");
      content.querySelector("[data-account-name-error]").hidden=true;
      updateNameReadiness();
    }
  });
  content.addEventListener("change",event=>{
    if(page==="account-security"&&event.target.matches("[data-short-risk]")){
      updateSecurityReadiness();return;
    }
    if(page!=="account-backup"||!event.target.matches("[data-backup-confirm]"))return;
    const next=content.querySelector("[data-backup-next]");
    if(next)next.disabled=!event.target.checked;
  });
  content.addEventListener("submit",event=>{
    if(page!=="account-name"||!event.target.matches("[data-account-name-form]"))return;
    event.preventDefault();
    const input=content.querySelector("[data-account-name]");
    const name=input.value.trim().slice(0,36);
    if(!name){
      input.setCustomValidity(tr("Enter an account name","请输入账户名称"));
      input.reportValidity();return;
    }
    input.value=name;
    const accountId="preview-created-v3";
    const others=state.accounts().filter(item=>item.id!==accountId&&item.address!==createdPreviewAddress);
    if(!state.saveAccounts([{id:accountId,name,address:createdPreviewAddress,type:"sample",hidden:false},...others])||
       !state.setActiveAccount(accountId)){
      const error=content.querySelector("[data-account-name-error]");
      error.textContent=tr("Unable to save account information","无法保存账户信息");
      error.hidden=false;return;
    }
    location.href=linkFor("account-congratulations",{name,security:securityChoice});
  });
  content.addEventListener("click",event=>{
    const nextSecurity=event.target.closest("[data-security-next]");
    if(page==="account-security"&&nextSecurity){
      updateSecurityReadiness();
      if(nextSecurity.disabled)return;
      const method=content.querySelector('input[name="account-unlock-method"]:checked')?.value||"biometric";
      content.querySelectorAll('input[type="password"]').forEach(input=>{input.value="";});
      location.href=linkFor("account-name",{security:method});
      return;
    }
    const createdCopy=event.target.closest("[data-copy-created-address]");
    if(page==="account-created"&&createdCopy){
      const feedback=(en,cn)=>{
        if(!toast)return;
        toast.textContent=tr(en,cn);
        toast.hidden=false;
      };
      if(!navigator.clipboard?.writeText){
        feedback("Copy unavailable","无法复制");
        return;
      }
      navigator.clipboard.writeText(createdPreviewAddress)
        .then(()=>feedback("Address copied","地址已复制"))
        .catch(()=>feedback("Copy unavailable","无法复制"));
      return;
    }
    if(page==="account-backup"){
      if(event.target.closest("[data-backup-regenerate]")){
        wordSet=(wordSet+1)%demoWordSets.length;
        demoWords=demoWordSets[wordSet];
        history.replaceState(null,"",linkFor("account-backup"));
        render();
        content.querySelector("[data-backup-regenerate]")?.focus();
        return;
      }
      const next=event.target.closest("[data-backup-next]");
      if(next){
        if(!next.disabled && content.querySelector("[data-backup-confirm]")?.checked){
          location.href=linkFor("account-backup-verify");
        }
        return;
      }
    }
    if(page==="account-backup-verify"){
      const choice=event.target.closest("[data-verify-word]");
      if(choice){
        const index=Number(choice.dataset.verifyWord);
        if(!choice.disabled&&verifiedOrder.length<wordCount&&!verifiedOrder.includes(index)){
          verifiedOrder.push(index);
          verificationError=false;
          updatePhraseVerification();
        }
        return;
      }
      const slot=event.target.closest("[data-verify-slot]");
      if(slot){
        const position=Number(slot.dataset.verifySlot);
        if(!slot.disabled&&position>=0&&position<verifiedOrder.length){
          verifiedOrder.splice(position,1);
          verificationError=false;
          updatePhraseVerification();
        }
        return;
      }
      if(event.target.closest("[data-verify-undo]")){
        if(verifiedOrder.length){verifiedOrder.pop();verificationError=false;updatePhraseVerification();}
        return;
      }
      if(event.target.closest("[data-verify-reset]")){
        verifiedOrder=[];
        verificationError=false;
        updatePhraseVerification();
        return;
      }
      const confirm=event.target.closest("[data-verify-confirm]");
      if(confirm){
        if(confirm.disabled||verifiedOrder.length!==wordCount)return;
        if(verifiedOrder.every((index,position)=>index===position)){
          location.href=linkFor("account-created");
        }else{
          verificationError=true;
          updatePhraseVerification();
        }
        return;
      }
    }
    const mover=event.target.closest("[data-visual-move]");
    if(mover){
      const i=displayAccounts.findIndex(a=>a.id===mover.dataset.id);
      const next=i+(mover.dataset.visualMove==="up"?-1:1);
      if(i<0||next<0||next>=displayAccounts.length)return;
      [displayAccounts[i],displayAccounts[next]]=[displayAccounts[next],displayAccounts[i]];
      const list=content.querySelector("[data-accounts-sort-preview]");
      if(list)list.innerHTML=displayAccounts.map((a,n)=>listRow(a,true,n,displayAccounts.length)).join("");
      return;
    }
    const control=event.target.closest("[data-account-action]");
    if(!control||page!=="account-details"||!account)return;
    const key=control.dataset.accountAction;
    if(key==="copy"){
      openSheet("Copy address","复制地址",
        '<p class="accounts-sheet-section">'+esc(account.address)+'</p>'+
        '<button type="button" class="settings-detail-cta is-muted" data-dialog-close>'+
        esc(tr("Close","关闭"))+'</button>',control);return;
    }
    if(key==="rename"){
      openSheet("Rename account","重命名账户",
        '<div class="settings-detail-field"><label for="accounts-rename">'+esc(tr("Account name","账户名称"))+
        '</label><input id="accounts-rename" type="text" maxlength="36" value="'+esc(account.name)+'" autocomplete="off"></div>'+
        sheetButtons(),control);return;
    }
    if(key==="toggle-visibility"){
      if(!canPreviewHide())return;
      previewHidden=!previewHidden;
      render();
      content.querySelector(".accounts-visibility-switch")?.focus();
      return;
    }
    if(key==="remove"){
      openSheet("Remove from Fresnica","从 Fresnica 中移除",
        '<div class="accounts-flow-alert"><b>'+esc(tr("The on-chain account will not be deleted","链上账户不会被删除"))+'</b>'+
        esc(tr("The native app may require additional checks before removing a local account record.",
          "原生 App 移除本地账户记录前可能还需进行安全检查。"))+'</div>'+
        sheetButtons(),control);
    }
  });
  sheetBody.addEventListener("click",event=>{
    if(event.target.closest("[data-dialog-close]")){closeSheet();return;}
    if(event.target.closest("[data-dialog-error]")){
      sheetBody.innerHTML='<div class="accounts-flow-alert" role="alert"><b>'+
        esc(tr("Unable to save changes","无法保存更改"))+'</b>'+
        esc(tr("Original account information is retained.",
          "原账户信息保持不变。"))+'</div>'+
        '<div class="settings-detail-dialog-actions"><button type="button" class="secondary" data-dialog-close>'+
        esc(tr("Close","关闭"))+'</button><button type="button" data-dialog-retry>'+
        esc(tr("Retry","重试"))+'</button></div>';
      sheetBody.querySelector("[data-dialog-retry]")?.focus();
      return;
    }
    if(event.target.closest("[data-dialog-retry]")){
      sheetBody.innerHTML=initialDialogMarkup;
      (sheetBody.querySelector("input")||sheetBody.querySelector("button"))?.focus();
      return;
    }
    if(event.target.closest("[data-dialog-preview]")){
      sheetBody.innerHTML='<div class="accounts-flow-alert"><b>'+
        esc(tr("Action closed","操作已关闭"))+'</b>'+
        esc(tr("Account information remains unchanged.","账户信息保持不变。"))+'</div>'+
        '<button type="button" class="settings-detail-cta is-muted" data-dialog-close>'+
        esc(tr("Close","关闭"))+'</button>';
      sheetBody.querySelector("button")?.focus();
    }
  });
  closeButton.addEventListener("click",closeSheet);
  overlay.addEventListener("click",event=>{if(event.target===overlay)closeSheet();});
  overlay.addEventListener("keydown",event=>{
    if(overlay.hidden)return;
    if(event.key==="Escape"){event.preventDefault();event.stopPropagation();closeSheet();return;}
    if(event.key!=="Tab")return;
    const focusable=[...overlay.querySelectorAll("button:not([disabled]),input:not([disabled])")];
    if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();}
  });
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!overlay.hidden){closeSheet();}});
  document.addEventListener("click",event=>{
    if(!event.target.closest("[data-gallery-language]"))return;
    queueMicrotask(render);
  });
  window.addEventListener("load",()=>{document.title="Fresnica — "+heading.textContent;});
  render();
})();
