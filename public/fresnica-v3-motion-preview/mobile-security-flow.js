/* Fresnica Security UI-only flow.
   No OS authentication, password collection, signer access, network or preference writes. */
(() => {
  const page=new URLSearchParams(location.search).get("view");
  if(!["security","recovery","passphrase"].includes(page))return;
  const phone=document.querySelector(".settings-detail-phone");
  if(!phone)return;
  window.FresnicaSecurityFlowActive=true;
  phone.classList.add("security-flow-phone");
  const content=phone.querySelector("#settings-detail-content");
  const heading=phone.querySelector("#settings-detail-title");
  const back=phone.querySelector(".secondary-back");
  const overlay=phone.querySelector(".settings-detail-sheet-overlay");
  const sheet=overlay?.querySelector(".settings-detail-sheet");
  const sheetTitle=phone.querySelector("#settings-detail-dialog-title");
  const sheetBody=phone.querySelector("#settings-detail-dialog-body");
  const closeButton=phone.querySelector(".settings-detail-sheet-close");
  const lang=()=>{
    try{return localStorage.getItem("fresnica-gallery-language")==="zh"?"zh":"en";}
    catch(_){return "en";}
  };
  const tr=(en,zh)=>lang()==="zh"?zh:en;
  const esc=v=>String(v).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const icon={
    finger:'<path d="M8 13V9a4 4 0 0 1 8 0v5M5 11V9a7 7 0 0 1 14 0v3M12 9v8M9 16c0 2 1 4 3 5m3-5c0 2-1 4-3 5"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    key:'<path d="M8 15a5 5 0 1 1 5-5 5 5 0 0 1-5 5zM12 13l9 9M17 18l2-2"/>'
  };
  const svg=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icon[name]+'</svg>';
  const chev='<svg viewBox="0 0 24 24" class="security-chevron" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
  const route=target=>"./mobile-settings-detail.html?view="+target;
  const section=(en,zh,body)=>'<h2 class="settings-detail-section-title">'+esc(tr(en,zh))+'</h2>'+
    '<section class="settings-detail-card">'+body+'</section>';
  const note=(en,zh)=>'<p class="security-footnote">'+esc(tr(en,zh))+'</p>';
  const message=(titleEn,titleZh,bodyEn,bodyZh,warning=false)=>
    '<div class="security-message'+(warning?' is-warning':'')+'"><strong>'+
    esc(tr(titleEn,titleZh))+'</strong>'+esc(tr(bodyEn,bodyZh))+'</div>';
  const action=(en,zh,which,muted=false)=>
    '<button type="button" class="settings-detail-cta'+(muted?' is-muted':'')+'" data-security-action="'+esc(which)+'">'+
    esc(tr(en,zh))+'</button>';
  const switchRow=(en,zh,subEn,subZh,iconName,key,on)=>
    '<div class="security-row"><span class="security-row-icon">'+svg(iconName)+'</span>'+
    '<span class="security-row-copy"><b>'+esc(tr(en,zh))+'</b><small>'+esc(tr(subEn,subZh))+
    '</small></span><button class="security-switch" type="button" role="switch"'+
    ' data-security-toggle="'+esc(key)+'" aria-label="'+esc(tr(en,zh))+'" aria-checked="'+String(on)+'"></button></div>';
  const selectRow=(en,zh,iconName,value,which)=>
    '<button class="security-row" type="button" data-security-action="'+esc(which)+'">'+
    '<span class="security-row-icon">'+svg(iconName)+'</span>'+
    '<span class="security-row-copy"><b>'+esc(tr(en,zh))+'</b></span>'+
    '<span class="security-value">'+esc(value)+'</span>'+chev+'</button>';
  const linkRow=(en,zh,iconName,target,description)=>{
    return '<a class="security-row" href="'+esc(route(target))+'"><span class="security-row-icon">'+svg(iconName)+
      '</span><span class="security-row-copy"><b>'+esc(tr(en,zh))+'</b>'+
      (description?'<small>'+esc(tr(description[0],description[1]))+'</small>':"")+
      '</span>'+chev+'</a>';
  };
  const sensitiveField=(id,en,zh)=>'<div class="security-field"><label for="'+id+'">'+
    esc(tr(en,zh))+'</label><input id="'+id+'" type="password" disabled aria-disabled="true" autocomplete="off"'+
    ' placeholder="'+esc(tr("Native app only","仅原生 App"))+'"></div>';
  const preview={bio:false,capture:true,timeout:"1 minute"};
  const timeoutChoices=[
    ["Immediately","立即","Immediately"],["1 minute","1 分钟","1 minute"],
    ["5 minutes","5 分钟","5 minutes"],["15 minutes","15 分钟","15 minutes"]
  ];
  let opener=null;
  const closeSheet=(restore=true)=>{
    overlay.hidden=true;
    sheetBody.replaceChildren();
    if(restore&&opener?.isConnected)opener.focus();
    opener=null;
  };
  const openSheet=(en,zh,body,trigger)=>{
    opener=trigger||document.activeElement;
    sheetTitle.textContent=tr(en,zh);
    sheetBody.innerHTML=body;
    overlay.hidden=false;
    (sheetBody.querySelector("button")||closeButton)?.focus();
  };
  const buttons=(primaryEn,primaryZh,primaryAction,cancelEn="Cancel",cancelZh="取消")=>
    '<div class="security-dialog-actions"><button type="button" class="is-muted" data-security-dialog="close">'+
      esc(tr(cancelEn,cancelZh))+'</button><button type="button" data-security-dialog="'+
      esc(primaryAction)+'">'+esc(tr(primaryEn,primaryZh))+'</button></div>';
  const singleClose=()=>'<div class="security-dialog-actions"><button type="button" data-security-dialog="close">'+
    esc(tr("Close","关闭"))+'</button></div>';
  const render=()=>{
    const title=page==="security"?tr("Security","安全设置"):page==="recovery"?tr("Recovery material","恢复材料"):tr("Change passphrase","修改应用口令");
    heading.textContent=title;
    document.title="Fresnica — "+title;
    back.href=page==="security"?"./mobile-settings.html":route("security");
    back.setAttribute("aria-label",tr("Back","返回"));
    phone.querySelector(".secondary-header-end").replaceChildren();
    let html="";
    if(page==="security"){
      const timeout=timeoutChoices.find(x=>x[2]===preview.timeout);
      html=section("APP ACCESS","应用访问",
        switchRow("Use biometrics","使用生物识别","Unlock app only","仅用于应用解锁","finger","bio",preview.bio)+
        selectRow("Lock after inactivity","离开后锁定","clock",tr(timeout[0],timeout[1]),"timeout")+
        switchRow("Screen capture protection","截屏保护","Android only","仅 Android","shield","capture",preview.capture))+
        section("RECOVERY","恢复管理",
          linkRow("Change passphrase","修改应用口令","lock","passphrase")+
          linkRow("Recovery material","恢复材料","key","recovery"))+
        action("Save security settings","保存安全设置","save")+
        note("UI preview only. Biometrics do not authorize signer operations.",
          "仅界面预览。生物识别不用于授权签名操作。");
    }else if(page==="recovery"){
      html=message("Keep recovery material private","妥善保管恢复材料",
        "Anyone with the recovery phrase or secret key may control the funds.",
        "任何获得助记词或私钥的人都可能控制账户资金。",true)+
        section("AUTHENTICATION","身份验证",'<div class="security-protected">'+
          sensitiveField("security-current-recovery","Current app passphrase","当前应用口令")+
          action("Reveal recovery material","显示恢复材料","reveal")+'</div>')+
        section("RECOVERY MATERIAL","恢复材料",
          '<div class="security-protected"><div class="security-material-mask" aria-label="'+
          esc(tr("Hidden recovery material","恢复材料已隐藏"))+'">•••• •••• ••••<small>'+
          esc(tr("Hidden","已隐藏"))+'</small></div>'+
          '<div class="security-action-pair"><button type="button" disabled aria-disabled="true">'+
          esc(tr("Copy · 30s","复制 · 30 秒"))+'</button><button type="button" disabled aria-disabled="true">'+
          esc(tr("Hide and clear","隐藏并清除"))+'</button></div></div>')+
        note("Reveal is limited to 60 seconds in the native app. No material is loaded here.",
          "原生 App 的恢复材料限时显示 60 秒。本网页不加载任何真实材料。");
    }else{
      html=section("APP PASSPHRASE","应用口令",
        '<div class="security-protected">'+
        sensitiveField("security-current","Current passphrase","当前口令")+
        sensitiveField("security-new","New passphrase","新口令")+
        sensitiveField("security-confirm","Confirm new passphrase","确认新口令")+
        '<p class="security-footnote">'+esc(tr("Recommended: at least 15 characters.","建议不少于 15 个字符。"))+
        '</p></div>')+
        action("Change passphrase","修改应用口令","change")+
        note("Inputs are disabled in the web preview. No password is collected or changed.",
          "网页预览已禁用输入，不会收集或更改任何口令。");
    }
    content.innerHTML=html;
  };
  const dialogResult=(type)=>{
    if(type==="save-result"){
      return message("Preview only","仅界面预览",
        "These controls represent a saved state. No device security setting was changed.",
        "这里仅展示保存后的界面状态，设备安全设置并未改变。")+singleClose();
    }
    if(type==="unavailable"){
      return message("Recovery unavailable","无法显示恢复材料",
        "The wallet must be unlocked in the native app. No recovery material was revealed.",
        "需在原生 App 中解锁钱包。未显示任何恢复材料。")+singleClose();
    }
    if(type==="change-success"){
      return message("Wallet locked","钱包已锁定",
        "Example of the successful native-app flow. No passphrase was changed.",
        "此处模拟原生 App 修改成功后锁定钱包的状态，实际口令未更改。")+singleClose();
    }
    return message("Changes not saved","更改未保存",
      "Example error state: the existing security settings remain unchanged.",
      "错误状态示例：原有安全设置保持不变。")+
      buttons("Retry preview","重新预览","retry");
  };
  content.addEventListener("click",event=>{
    const toggle=event.target.closest("[data-security-toggle]");
    if(toggle&&page==="security"){
      if(toggle.dataset.securityToggle==="bio"){
        preview.bio=!preview.bio;
        render();
      }else if(preview.capture){
        openSheet("Disable screen protection?","关闭截屏保护？",
          message("Screen capture risk","截屏风险",
            "Screenshots and screen recordings may expose sensitive wallet information.",
            "屏幕截图和录屏可能暴露敏感的钱包信息。",true)+
          buttons("Preview disable","预览关闭","confirm-disable"),toggle);
      }else{preview.capture=true;render();}
      return;
    }
    const actionButton=event.target.closest("[data-security-action]");
    if(!actionButton)return;
    const actionName=actionButton.dataset.securityAction;
    if(actionName==="timeout"){
      const items=timeoutChoices.map(([en,zh,value])=>
        '<button class="security-row" type="button" data-security-timeout="'+esc(value)+'">'+
        '<span class="security-row-copy"><b>'+esc(tr(en,zh))+'</b></span>'+
        (preview.timeout===value?'<span class="security-value" aria-hidden="true">✓</span>':"")+'</button>').join("");
      openSheet("Lock after inactivity","离开后锁定",'<section class="settings-detail-card">'+items+'</section>',actionButton);
      return;
    }
    if(actionName==="save"){
      openSheet("Save security settings","保存安全设置",
        message("Preview changes","预览设置",
          "Save flow illustration only. Biometric or screen protection settings are not modified.",
          "仅演示保存流程，不会修改生物识别或截屏保护设置。")+
        '<div class="security-dialog-actions"><button type="button" class="is-muted" data-security-dialog="save-error">'+
        esc(tr("Error state","错误状态"))+'</button><button type="button" data-security-dialog="save-result">'+
        esc(tr("Saved state","保存状态"))+'</button></div>',actionButton);
    }
    if(actionName==="reveal"){
      openSheet("Reveal recovery material","显示恢复材料",
        message("Native authentication required","需要原生 App 验证",
          "The recovery material cannot be accessed in a web UI preview.",
          "网页 UI 预览无法访问恢复材料。")+
        buttons("Preview unavailable","预览不可用状态","unavailable"),actionButton);
    }
    if(actionName==="change"){
      openSheet("Change passphrase","修改应用口令",
        message("Native app required","需要原生 App",
          "Password fields are disabled. Choose a UI outcome to inspect the flow.",
          "口令输入框已禁用。可以查看不同的流程结果界面。")+
        '<div class="security-dialog-actions"><button type="button" class="is-muted" data-security-dialog="change-error">'+
        esc(tr("Error state","错误状态"))+'</button><button type="button" data-security-dialog="change-success">'+
        esc(tr("Success state","成功状态"))+'</button></div>',actionButton);
    }
  });
  sheetBody.addEventListener("click",event=>{
    const choice=event.target.closest("[data-security-timeout]");
    if(choice){
      preview.timeout=choice.dataset.securityTimeout;
      closeSheet();render();
      return;
    }
    const button=event.target.closest("[data-security-dialog]");
    if(!button)return;
    const command=button.dataset.securityDialog;
    if(command==="close"){closeSheet();return;}
    if(command==="confirm-disable"){
      preview.capture=false;closeSheet();render();return;
    }
    if(command==="retry"){
      closeSheet();render();return;
    }
    if(["save-result","save-error","unavailable","change-success","change-error"].includes(command)){
      sheetTitle.textContent=tr("Preview result","预览结果");
      sheetBody.innerHTML=dialogResult(command);
      sheetBody.querySelector("button")?.focus();
    }
  });
  closeButton.addEventListener("click",()=>closeSheet());
  overlay.addEventListener("click",event=>{if(event.target===overlay)closeSheet();});
  overlay.addEventListener("keydown",event=>{
    if(overlay.hidden)return;
    if(event.key==="Escape"){event.preventDefault();event.stopPropagation();closeSheet();return;}
    if(event.key!=="Tab")return;
    const focusable=[...sheet.querySelectorAll("button:not([disabled]),input:not([disabled]),a[href]")];
    if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  document.addEventListener("click",event=>{
    if(event.target.closest("[data-gallery-language]"))queueMicrotask(render);
  });
  render();
})();
