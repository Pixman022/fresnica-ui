/* Fresnica Address book and Send recipient picker: UI demo only.
   Sample contacts are static; nothing is saved, scanned, shared or transferred. */
(() => {
  const samples = [
    {id:"alex",name:"Alex",address:"GA4M…DF7R",memoType:"none",memo:""},
    {id:"studio",name:"Studio",address:"GB2Q…L5NN",memoType:"text",memo:"Invoice 21"},
    {id:"exchange",name:"Exchange",address:"GCL8…PS2F",memoType:"id",memo:"10249"},
  ];
  const lang = () => {
    try{return localStorage.getItem("fresnica-gallery-language")==="zh"?"zh":"en";}
    catch(_){return "en";}
  };
  const tr = (en,zh) => lang()==="zh"?zh:en;
  const esc = text => String(text).replace(/[&<>"']/g,ch=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[ch]));
  const paths={
    search:'<circle cx="10.8" cy="10.8" r="7"/><path d="m16 16 5 5"/>',
    book:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18M11 9h6"/>',
    arrow:'<path d="m9 18 6-6-6-6"/>',
    scan:'<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2H5"/><path d="M8 12h8"/>',
  };
  const svg = name => '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>';
  const avatar = name => '<span class="contacts-avatar" aria-hidden="true">'+esc(name.slice(0,1).toUpperCase())+'</span>';
  const addressRow = (name,value) => '<div class="contacts-pair"><span class="contacts-pair-label">'+
    esc(name)+'</span><span class="contacts-pair-value">'+esc(value)+'</span></div>';
  const section = (en,zh,contents) => '<h2 class="settings-detail-section-title">'+
    esc(tr(en,zh))+'</h2><section class="settings-detail-card">'+contents+'</section>';
  const link = (view,params={}) => {
    const search=new URLSearchParams({view});
    Object.entries(params).forEach(([key,value])=>search.set(key,String(value)));
    return "./mobile-settings-detail.html?"+search.toString();
  };
  const sheetActions = (en,zh,action,allowCancel=true) =>
    '<div class="contacts-sheet-actions">'+
    (allowCancel?'<button type="button" class="is-muted" data-contacts-action="close">'+esc(tr("Cancel","取消"))+'</button>':"")+
    '<button type="button" data-contacts-action="'+esc(action)+'">'+esc(tr(en,zh))+'</button></div>';

  const settingsPhone=document.querySelector(".settings-detail-phone");
  const page=new URLSearchParams(location.search).get("view");
  if(settingsPhone && (page==="contacts" || page==="contact-details")){
    window.FresnicaContactsFlowActive=true;
    settingsPhone.classList.add("contacts-flow-phone");
    const content=settingsPhone.querySelector("#settings-detail-content");
    const heading=settingsPhone.querySelector("#settings-detail-title");
    const back=settingsPhone.querySelector(".secondary-back");
    const title=settingsPhone.querySelector("#settings-detail-dialog-title");
    const body=settingsPhone.querySelector("#settings-detail-dialog-body");
    const overlay=settingsPhone.querySelector(".settings-detail-sheet-overlay");
    const close=settingsPhone.querySelector(".settings-detail-sheet-close");
    const target=new URLSearchParams(location.search).get("contact")||"alex";
    const chosen=samples.find(x=>x.id===target);
    const visualState=new URLSearchParams(location.search).get("state");
    let activeSearch="";
    let savedMarkup="";
    let savedTitle=["Contact editor","编辑联系人"];
    let dialogOpener=null;
    const contactRow = person =>
      '<a class="contacts-list-row" href="'+esc(link("contact-details",{contact:person.id}))+'">'+
      avatar(person.name)+'<span class="contacts-item-copy"><b>'+esc(person.name)+'</b>'+
      '<small>'+esc(person.address)+'</small>'+
      (person.memo?'<small>Memo: '+esc(person.memo)+'</small>':"")+
      '</span><svg class="contacts-list-chevron" viewBox="0 0 24 24" aria-hidden="true">'+paths.arrow+'</svg></a>';
    const listResults = query => {
      if(visualState==="error")return '<div class="settings-detail-empty"><b>'+
        esc(tr("Contacts unavailable","通讯录无法读取"))+'</b>'+
        esc(tr("Example of a storage error state.","这里展示存储错误状态。"))+
        '<div><a class="contacts-flow-link" href="'+esc(link("contacts"))+'">'+
        esc(tr("Retry preview","重新预览"))+'</a></div></div>';
      const filtered=(visualState==="empty"?[]:samples).filter(person=>
        [person.name,person.address,person.memo].some(v=>v.toLowerCase().includes(query.toLowerCase())));
      if(!filtered.length)return '<div class="settings-detail-empty"><b>'+
        esc(tr(query?"No matches":"No contacts yet",query?"没有匹配的联系人":"暂无联系人"))+'</b>'+
        esc(tr(query?"Try another name or address.":"Add a contact to get started.",
          query?"试试其他名称或地址。":"点击添加联系人以开始。"))+'</div>';
      return filtered.map(contactRow).join("");
    };
    const render = () => {
      back.href=page==="contacts"?"./mobile-settings.html":link("contacts");
      back.setAttribute("aria-label",tr("Back","返回"));
      heading.textContent=tr(page==="contacts"?"Address book":"Contact details",page==="contacts"?"通讯录":"联系人详情");
      document.title="Fresnica — "+heading.textContent;
      let html;
      if(page==="contacts"){
        html='<div class="contacts-search" role="search">'+svg("search")+
          '<input type="search" autocomplete="off" data-contacts-search aria-label="'+esc(tr("Search contacts","搜索联系人"))+
          '" placeholder="'+esc(tr("Search name, address, memo","搜索姓名、地址、Memo"))+
          '" value="'+esc(activeSearch)+'"></div>'+
          section("CONTACTS","联系人",'<div data-contacts-list>'+listResults(activeSearch)+'</div>')+
          '<button type="button" class="settings-detail-cta" data-contacts-open="add">'+esc(tr("Add contact","添加联系人"))+'</button>'+
          '<p class="contacts-flow-note">'+esc(tr("Sample contacts · Local labels are not verified identities.",
            "示例联系人 · 本地标签不代表身份已验证。"))+'</p>';
      }else if(chosen){
        html='<div class="contacts-detail-hero">'+avatar(chosen.name)+'<h2>'+esc(chosen.name)+'</h2>'+
          '<small>'+esc(tr("Sample contact","示例联系人"))+'</small></div>'+
          section("CONTACT INFORMATION","联系信息",
            addressRow(tr("Stellar address","Stellar 地址"),chosen.address)+
            addressRow(tr("Memo type","Memo 类型"),
              chosen.memoType==="none"?tr("None","无"):chosen.memoType==="text"?tr("Text","文本"):tr("ID","数字"))+
            (chosen.memo?addressRow("Memo",chosen.memo):""))+
          section("ACTIONS","操作",
            '<button type="button" class="settings-detail-row" data-contacts-open="edit">'+
              '<span class="settings-detail-row-copy"><b>'+esc(tr("Edit contact","编辑联系人"))+'</b></span>'+
              '<svg class="settings-detail-chevron" viewBox="0 0 24 24" aria-hidden="true">'+paths.arrow+'</svg></button>'+
            '<button type="button" class="settings-detail-row" data-contacts-open="share">'+
              '<span class="settings-detail-row-copy"><b>'+esc(tr("Share contact","分享联系人"))+'</b></span>'+
              '<svg class="settings-detail-chevron" viewBox="0 0 24 24" aria-hidden="true">'+paths.arrow+'</svg></button>'+
            '<button type="button" class="settings-detail-row" data-contacts-open="delete">'+
              '<span class="settings-detail-row-copy"><b>'+esc(tr("Delete contact","删除联系人"))+'</b></span>'+
              '<svg class="settings-detail-chevron" viewBox="0 0 24 24" aria-hidden="true">'+paths.arrow+'</svg></button>')+
          '<p class="contacts-flow-note">'+esc(tr("Preview only · No contact record is changed.",
            "仅界面预览 · 不会修改联系人记录。"))+'</p>';
      }else{
        html=section("CONTACT","联系人",'<div class="settings-detail-empty">'+esc(tr(
          "Contact not found","未找到联系人"))+'</div>')+
          '<a href="'+esc(link("contacts"))+'" class="settings-detail-cta is-muted">'+
          esc(tr("Back to Address book","返回通讯录"))+'</a>';
      }
      content.innerHTML=html;
    };
    const openSheet = (en,zh,markup,source) => {
      dialogOpener=source||document.activeElement;
      savedTitle=[en,zh];
      title.textContent=tr(en,zh);
      savedMarkup=markup;
      body.innerHTML=markup;
      overlay.hidden=false;
      (body.querySelector("input")||body.querySelector("button")||close)?.focus();
    };
    const closeSheet = () => {
      overlay.hidden=true;body.replaceChildren();
      if(dialogOpener?.isConnected)dialogOpener.focus();
      dialogOpener=null;
    };
    const editorMarkup = (person) => {
      const editing=!!person;
      const field=(id,en,zh,value,placeholder) =>
        '<div class="contacts-field"><label for="contacts-'+id+'">'+esc(tr(en,zh))+'</label>'+
        '<input id="contacts-'+id+'" autocomplete="off" type="text" value="'+esc(value||"")+
        '" placeholder="'+esc(placeholder||"")+'"></div>';
      return '<div class="contacts-field-group">'+
        field("name","Name","名称",person?.name,tr("Contact name","联系人名称"))+
        '<div class="contacts-field"><label for="contacts-address">'+esc(tr("Stellar G address","Stellar G 地址"))+'</label>'+
        '<div class="contacts-field-row"><input id="contacts-address" type="text" autocomplete="off" value="'+esc(person?.address||"")+
        '" placeholder="G..." spellcheck="false" /><button type="button" class="contacts-icon-button" data-contacts-action="scan" aria-label="'+
        esc(tr("Scan QR code","扫描二维码"))+'" title="'+esc(tr("Scan QR code","扫描二维码"))+'">'+svg("scan")+'</button></div></div>'+
        '<div class="contacts-field"><label for="contacts-memo-type">'+esc(tr("Memo type","Memo 类型"))+'</label>'+
        '<select id="contacts-memo-type">'+
        [["none","None","无"],["text","Text","文本"],["id","ID","数字"],["hash","Hash","哈希"],["return","Return","返回"]]
          .map(([value,en,zh])=>'<option value="'+value+'"'+((person?.memoType||"none")===value?" selected":"")+">"+esc(tr(en,zh))+'</option>').join("")+
        '</select></div>'+
        field("memo","Memo (optional)","Memo（可选）",person?.memo||"",tr("Memo value","Memo 内容"))+
        '</div><p class="contacts-preview-hint">'+esc(tr("G addresses only · Values are not saved in the UI preview.",
          "仅支持 G 地址 · 网页预览不保存输入内容。"))+'</p>'+
        sheetActions(editing?"Save":"Add contact",editing?"保存":"添加联系人","save");
    };
    content.addEventListener("input",event=>{
      if(!event.target.matches("[data-contacts-search]"))return;
      activeSearch=event.target.value;
      const results=content.querySelector("[data-contacts-list]");
      if(results)results.innerHTML=listResults(activeSearch);
    });
    content.addEventListener("click",event=>{
      const control=event.target.closest("[data-contacts-open]");
      if(!control)return;
      const mode=control.dataset.contactsOpen;
      if(mode==="add"||mode==="edit"){
        openSheet(mode==="add"?"Add contact":"Edit contact",mode==="add"?"添加联系人":"编辑联系人",
          editorMarkup(mode==="edit"?chosen:null),control);
      }else if(mode==="share"&&chosen){
        openSheet("Share contact","分享联系人",
          '<div class="contacts-sheet-alert"><strong>'+esc(chosen.name)+'</strong>'+
          esc(chosen.address+(chosen.memo?" · Memo "+chosen.memo:""))+'</div>'+
          '<p class="contacts-preview-hint">'+esc(tr("Only public fields appear in this preview. No system share dialog will open.",
            "仅展示可公开信息，不调用系统分享功能。"))+'</p>'+
          sheetActions("Share","分享","share"),control);
      }else if(mode==="delete"&&chosen){
        openSheet("Delete contact?","删除联系人？",
          '<div class="contacts-sheet-alert"><strong>'+esc(chosen.name)+'</strong>'+
          esc(tr("This would remove the local contact, not the on-chain account.",
            "此操作只会删除本地联系人，不会删除链上账户。"))+'</div>'+
          sheetActions("Delete","删除","delete"),control);
      }
    });
    body.addEventListener("click",event=>{
      const button=event.target.closest("[data-contacts-action]");
      if(!button)return;
      const action=button.dataset.contactsAction;
      if(action==="close"){closeSheet();return;}
      if(action==="scan"){
        body.innerHTML='<div class="contacts-scanner-frame" aria-label="'+
          esc(tr("Camera preview frame","相机预览框"))+'">'+svg("scan")+'</div>'+
          '<p class="contacts-preview-hint">'+esc(tr("Camera scanning is available only in the native app.",
            "扫码功能仅在原生 App 中可用。"))+'</p>'+
          sheetActions("Show invalid QR state","查看无效二维码状态","scan-error")+
          '<button type="button" class="settings-detail-cta is-muted" data-contacts-action="back-editor">'+
          esc(tr("Enter manually","手动输入"))+'</button>';
        title.textContent=tr("Scan QR code","扫描二维码");
        body.querySelector("button")?.focus();
        return;
      }
      if(action==="scan-error"){
        body.innerHTML='<div class="contacts-sheet-alert" role="alert"><strong>'+
          esc(tr("QR code not recognized","无法识别二维码"))+'</strong>'+
          esc(tr("This is a visual error state. You can try again or enter an address manually.",
            "这里只演示错误状态，可重新扫描或手动输入。"))+'</div>'+
          sheetActions("Try again","重新扫描","scan")+
          '<button type="button" class="settings-detail-cta is-muted" data-contacts-action="back-editor">'+
          esc(tr("Enter manually","手动输入"))+'</button>';
        return;
      }
      if(action==="back-editor"){
        body.innerHTML=savedMarkup;
        title.textContent=tr(savedTitle[0],savedTitle[1]);
        (body.querySelector("input")||body.querySelector("button"))?.focus();
        return;
      }
      if(["save","share","delete"].includes(action)){
        body.innerHTML='<div class="contacts-sheet-alert" role="status"><strong>'+
          esc(tr("UI preview complete","界面预览已完成"))+'</strong>'+
          esc(tr("No contact was saved, shared or deleted.",
            "未保存、分享或删除任何联系人。"))+'</div>'+
          '<button type="button" class="settings-detail-cta is-muted" data-contacts-action="close">'+
          esc(tr("Close","关闭"))+'</button>';
        body.querySelector("button")?.focus();
      }
    });
    close.addEventListener("click",closeSheet);
    overlay.addEventListener("click",event=>{if(event.target===overlay)closeSheet();});
    overlay.addEventListener("keydown",event=>{
      if(overlay.hidden)return;
      if(event.key==="Escape"){event.preventDefault();event.stopPropagation();closeSheet();return;}
      if(event.key!=="Tab")return;
      const focus=[...overlay.querySelectorAll("button:not([disabled]),input:not([disabled]),select:not([disabled])")];
      if(!focus.length)return;
      const first=focus[0],last=focus[focus.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    });
    document.addEventListener("click",event=>{
      if(event.target.closest("[data-gallery-language]"))queueMicrotask(render);
    });
    render();
    window.addEventListener("load",()=>{document.title="Fresnica — "+heading.textContent;});
    return;
  }

  // The picker is a separate bottom sheet on Send, not a transfer or signing operation.
  const sendPhone=document.querySelector('.secondary-phone[data-secondary-screen="send"]');
  if(!sendPhone)return;
  const opener=sendPhone.querySelector("[data-contacts-choose-recipient]");
  const destination=sendPhone.querySelector("#secondary-send-recipient");
  if(!opener||!destination)return;
  const status=sendPhone.querySelector("[data-contacts-selected-preview]");
  const wrapper=document.createElement("div");
  wrapper.className="home11-action-overlay contacts-picker-overlay";
  wrapper.hidden=true;
  wrapper.innerHTML='<div class="home11-action-backdrop" data-contacts-picker-dismiss></div>'+
    '<section id="contacts-picker-dialog" class="home11-action-sheet contacts-picker-sheet" role="dialog" aria-modal="true" aria-labelledby="contacts-picker-title">'+
    '<span class="home11-action-handle" aria-hidden="true"></span>'+
    '<div class="contacts-picker-heading"><h2 id="contacts-picker-title"></h2>'+
    '<button type="button" data-contacts-picker-dismiss aria-label="Close">×</button></div>'+
    '<input type="search" class="contacts-picker-search" autocomplete="off" data-contacts-picker-search>'+
    '<div data-contacts-picker-lists></div><button type="button" class="contacts-picker-cancel" data-contacts-picker-dismiss>Cancel</button></section>';
  sendPhone.appendChild(wrapper);
  const title=wrapper.querySelector("#contacts-picker-title");
  const search=wrapper.querySelector("[data-contacts-picker-search]");
  const list=wrapper.querySelector("[data-contacts-picker-lists]");
  const state=window.FresnicaPreviewState;
  const myAccounts=(state?.accounts()||[]).filter(a=>!a.hidden&&String(a.address).startsWith("G"))
    .map(a=>({id:"account-"+a.id,name:a.name,address:a.address,memo:"",kind:"account"}));
  const people=samples.map(item=>({...item,kind:"contact"}));
  const all=[...people,...myAccounts];
  let currentQuery="";
  const renderPicker=()=>{
    title.textContent=tr("Choose recipient","选择收款人");
    wrapper.querySelector(".contacts-picker-cancel").textContent=tr("Cancel","取消");
    search.placeholder=tr("Search name, address or Memo","按名称、地址或 Memo 搜索");
    search.setAttribute("aria-label",tr("Search recipients","搜索收款人"));
    const filtered=all.filter(item=>[item.name,item.address,item.memo].some(x=>
      x.toLowerCase().includes(currentQuery.toLowerCase())));
    const group=(kind,en,zh)=>{
      const matches=filtered.filter(item=>item.kind===kind);
      if(!matches.length)return "";
      return '<h3 class="contacts-picker-section">'+esc(tr(en,zh))+'</h3>'+
        '<div class="contacts-picker-list">'+matches.map(item=>
          '<button type="button" class="contacts-picker-item" data-contacts-pick="'+esc(item.id)+'">'+
          '<span class="contacts-picker-avatar" aria-hidden="true">'+esc(item.name.slice(0,1).toUpperCase())+'</span>'+
          '<span class="contacts-picker-copy"><b>'+esc(item.name)+'</b><small>'+esc(item.address)+'</small>'+
          (item.memo?'<small>Memo: '+esc(item.memo)+'</small>':"")+'</span></button>').join("")+'</div>';
    };
    list.innerHTML=filtered.length?group("contact","ADDRESS BOOK","通讯录")+
      group("account","MY ACCOUNTS","我的账户"):
      '<div class="contacts-picker-empty">'+esc(tr("No matching recipients","没有匹配的收款人"))+'</div>';
  };
  const closePicker=()=>{
    wrapper.hidden=true;
    opener.setAttribute("aria-expanded","false");
    opener.focus();
  };
  opener.addEventListener("click",()=>{
    currentQuery="";
    search.value="";
    renderPicker();
    wrapper.hidden=false;
    opener.setAttribute("aria-expanded","true");
    search.focus();
  });
  search.addEventListener("input",()=>{currentQuery=search.value;renderPicker();});
  wrapper.addEventListener("click",event=>{
    if(event.target.closest("[data-contacts-picker-dismiss]")){closePicker();return;}
    const choice=event.target.closest("[data-contacts-pick]");
    if(!choice)return;
    const selected=all.find(item=>item.id===choice.dataset.contactsPick);
    if(!selected)return;
    // Fill a clearly abbreviated example to demonstrate navigation, never a usable recipient.
    destination.value=selected.address;
    destination.dataset.previewRecipient="true";
    if(status)status.textContent=tr("Sample recipient: ","示例收款人：")+selected.name;
    closePicker();
    destination.focus();
  });
  wrapper.addEventListener("keydown",event=>{
    if(wrapper.hidden)return;
    if(event.key==="Escape"){event.preventDefault();event.stopPropagation();closePicker();return;}
    if(event.key!=="Tab")return;
    const nodes=[...wrapper.querySelectorAll("button:not([disabled]),input:not([disabled])")];
    if(!nodes.length)return;
    const first=nodes[0],last=nodes[nodes.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  destination.addEventListener("input",()=>{
    if(status)status.textContent="";
    delete destination.dataset.previewRecipient;
  });
  document.addEventListener("click",event=>{
    if(!event.target.closest("[data-gallery-language]"))return;
    queueMicrotask(()=>{
      const selected=status?.textContent?.includes(":")||status?.textContent?.includes("：");
      renderPicker();
      if(selected&&status){
        const name=status.textContent.split(/[:：]/).slice(1).join(":").trim();
        status.textContent=tr("Sample recipient: ","示例收款人：")+name;
      }
    });
  });
})();
