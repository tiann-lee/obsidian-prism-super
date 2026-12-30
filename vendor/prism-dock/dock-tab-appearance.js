// Obsidian Prism Dock -- Appearance Tab
(function(G){'use strict';if(!G)return;
const F=Object.freeze,MV=new Set(['off','subtle','standard','ultra']),CC=F({palette:1,lightPreset:1,darkAura:1,accentTone:1,cornerStyle:1,logoInk:1,supportsWallpaper:1,supportsMascot:1}),BC=F({...CC,palette:false,lightPreset:false,darkAura:false,accentTone:false,cornerStyle:false,supportsWallpaper:false,supportsMascot:false}),LG=F({palette:{claude:'warm'},performanceMode:{auto:'balanced',eco:'performance'}});
const SCENE_PRESETS=F({
  ultra:F({motionLevel:'ultra',targetFps:'180',homeRipple:!0,homeGlow:!0,sidebarCompact:!1,smoothCaret:!0,ambientIntensity:'100'}),
  focus:F({motionLevel:'subtle',targetFps:'120',homeRipple:!1,homeGlow:!1,convRipple:'off',mascot:'off',sidebarCompact:!0,smoothCaret:!0,ambientIntensity:'35'}),
  eco:F({motionLevel:'off',targetFps:'60',homeRipple:!1,homeGlow:!1,convRipple:'off',mascot:'off',sidebarCompact:!1,smoothCaret:!1,ambientIntensity:'0'}),
});
const gR=(x,ck,gk)=>x?.[ck]||G[gk]||(typeof window!=='undefined'?window[gk]:null)||null;
const gK=(x)=>gR(x,'uiKit','__agPrismDockUiKit'),gB=(x)=>gR(x,'bridges','__agPrismDockBridges'),gS=(x)=>gR(x,'store','__agPrismDockStore'),gSp=(x)=>gR(x,'specimen','__agPrismDockSpecimen');
const gW=(x)=>x?.win||(typeof window!=='undefined'?window:G),dEl=(x)=>(x?.doc||(typeof document!=='undefined'?document:null))?.documentElement;
const DF=F({themeOverride:'auto',themeId:'classic',darkAura:'subtle',homeUsagePanel:!0,homeGlow:!0,homeGlowColor:'follow',homeRipple:!0,composerRestyle:!0,composerRadius:'default',composerPrismRim:'on',placeholderStyle:'studio',codeLigatures:!1,ignoreReducedMotion:!1,uiFont:'default',uiFontCustom:'',terminalFont:'default',terminalFontCustom:'',customCss:'off',chatFontWeight:'standard',convTextColor:'on',hostAccent:'off',spinnerTone:'classic',titlebarIconBlend:!0,ambientGlowStyle:'ascii',ambientGlowColor:'auto',ambientGlowCustomHex:'#7c3aed',ambientGlowHeight:'0.2',ambientGlowCellSize:'9',ambientGlowDensity:'0.65',ambientGlowSpeed:'0.5',ambientGlowClickBurst:'on',...(G.__agPrismDockStore?.DEFAULT_CONFIG||null)});
const dF=(x)=>{const s=gS(x)?.DEFAULT_CONFIG;return s?{...DF,...s}:DF;};
const C={mt:'',m:null,mp:'',ca:null};
const RAD_LBL=F({default:'wsRadDef',sharp:'wsRadSharp',medium:'wsRadMed',round:'wsRadRound',pill:'wsRadPill'});
const nRad=(v)=>{const s=typeof v==='string'?v.trim().toLowerCase():'';return s==='sharp'||s==='medium'||s==='round'||s==='pill'?s:'default';};
const nRim=(v)=>{const s=typeof v==='string'?v.trim().toLowerCase():'';return s==='silver'?'silver':s==='accent'||s==='theme'?'accent':(v===false||s==='false'||s==='off')?'off':'on';};
const sDis=(r,off)=>{if(!r)return;const d=!!off;r.classList?.toggle?.('is-disabled',d);const sg=r.querySelector?.('.seg-group,.prism-seg');if(sg){sg.classList?.toggle?.('is-disabled',d);d?sg.setAttribute?.('aria-disabled','true'):sg.removeAttribute?.('aria-disabled');}for(const b of r.querySelectorAll?.('button,[role="switch"]')||[]){b.disabled=d;d?b.setAttribute?.('disabled',''):b.removeAttribute?.('disabled');d?b.setAttribute?.('aria-disabled','true'):b.removeAttribute?.('aria-disabled');}};
const sCol=(el,h)=>{if(!el)return;h=!!h;el.setAttribute('data-collapsed',h?'1':'0');if(h){el.setAttribute('aria-hidden','true');el.setAttribute('inert','');}else{el.removeAttribute('aria-hidden');el.removeAttribute('inert');}};
const subBox=(x,M,id,col,ks)=>{const w=M(x,'div',{class:'ws-subparams','data-app-subparams':id},[M(x,'div',{class:'ws-subparams-inner'},ks.filter(Boolean))]);sCol(w,col);return w;};
const tx=(x,k,fb)=>gB(x)?.tx?gB(x).tx(x,k,fb):/* CH20_ELIDE_START */(typeof x?.t==='function'?x.t(k,fb):fb||k)/* CH20_ELIDE_END */;
const gC=(x)=>gB(x)?.gCfg?gB(x).gCfg(x):/* CH20_ELIDE_START */(x?.state?.config&&typeof x.state.config==='object'?x.state.config:(x?.state||{}))/* CH20_ELIDE_END */;
const vO=(c,k,df=DF)=>{const r=c[k];if(r==null)return df[k];if(typeof df[k]==='boolean')return typeof r==='boolean'?r:r==='on'||r==='true'||r==='1';const s=String(r),m=LG[k];return m&&Object.prototype.hasOwnProperty.call(m,s)?m[s]:s;};
const ACCENT_DOTS=F({follow:'linear-gradient(135deg,#60a5fa,#a78bfa,#38bdf8)',cobalt:'#60a5fa',iris:'#a78bfa',amber:'#f2b84b',mono:'#94a3b8'});
const hasAstra=(x)=>false;
const isW=(x)=>{const st=x?.state||{},sw=gS(x)?.getState?.()?.wallpaper;if(st.wallpaper?.config?.enabled||st.wallpaper?.enabled||sw?.config?.enabled||sw?.enabled)return true;try{const h=dEl(x),l=h?.getAttribute?.('data-ag-wp-live');return h?.getAttribute?.('data-ag-prism-wallpaper')==='on'||l==='1'||l==='dark'||l==='light';}catch{return false;}};
const rTh=(x,c)=>{const o=vO(c,'themeOverride');if(o==='dark'||o==='light')return o;const s=x?.state||{},cd=s.resolvedTheme||s.effectiveTheme||s.hostTheme||s.activeTheme||s.theme;if(cd==='light'||cd==='dark')return cd;try{const a=dEl(x)?.getAttribute?.('data-ag-cs-theme');if(a==='light'||a==='dark')return a;}catch{}return'dark';};
const gEN=(x)=>{const e=gW(x)?.electronNative;return e&&typeof e.getZoomLevel==='function'&&typeof e.zoomIn==='function'&&typeof e.zoomOut==='function'&&typeof e.resetZoom==='function'?e:null;};
const gMf=(x,id)=>id==='classic'?{id:'classic',name:'Classic Obsidian',capabilities:{...CC}}:id==='borealis'?{id:'borealis',name:'Borealis',capabilities:{...BC}}:(x?.state?.themeManifest&&(!x.state.themeManifest.id||x.state.themeManifest.id===id)?x.state.themeManifest:(C.m&&C.mt===id?C.m:{id,name:id,capabilities:{...CC}}));
const hC=(id,m,k)=>id==='classic'||!m?.capabilities||typeof m.capabilities!=='object'||!Object.prototype.hasOwnProperty.call(m.capabilities,k)||m.capabilities[k]!==false;
const emMot=(x,lv)=>{const w=gW(x),d=x?.doc||(typeof document!=='undefined'?document:null),h=d?.documentElement;if(h&&(gC(x)?.themeId==='borealis'||h.hasAttribute?.('data-ag-borealis-motion')))try{h.setAttribute('data-ag-borealis-motion',lv);}catch{}const CE=w?.CustomEvent||(typeof CustomEvent==='function'?CustomEvent:null);if(CE){const dt={motionLevel:lv,effectiveMotion:lv,off:lv==='off'};try{w?.dispatchEvent?.(new CE('ag-br:motion-change',{detail:dt}));}catch{}try{d?.dispatchEvent?.(new CE('ag-br:motion-change',{detail:dt}));}catch{}}};
const pt=(x,o)=>{const p=typeof x?.patchConfig==='function'?Promise.resolve(x.patchConfig(o)).catch((e)=>{x.showHumanError?x.showHumanError(e||{code:'config_write_failed'}):/* CH20_ELIDE_START */x.toast?.(tx(x,'statusOffline'),'err')/* CH20_ELIDE_END */;return null;}):Promise.resolve(null);if(o&&typeof o==='object'&&('motionLevel'in o||'performanceMode'in o)){const lv=o.performanceMode==='performance'?'off':String(o.motionLevel||gC(x)?.motionLevel||'ultra').trim().toLowerCase();if(MV.has(lv))emMot(x,lv);}return p;};
const sTM=(x,v)=>{const m=(v==='dark'||v==='light'||v==='auto')?v:'auto';if(typeof x?.setThemeMode==='function')return Promise.resolve(x.setThemeMode(m));const w=gW(x);if(typeof w?.__agPrismToggleTheme==='function')try{const r=w.__agPrismToggleTheme(m);gS(x)?.syncFromShell?.({config:{...gC(x),themeOverride:r?.themeOverride||m},themeOverride:r?.themeOverride||m,resolvedTheme:r?.effectiveTheme});return Promise.resolve(r);}catch{}return pt(x,{themeOverride:m});};
const syA=(x,tid)=>{
  const st=x.state&&typeof x.state==='object'?x.state:null;
  if(tid==='borealis'){C.mt=tid;C.m={id:'borealis',name:'Borealis',builtin:true,kind:'theme',capabilities:{...BC}};if(st)st.themeManifest=C.m;return;}
  if(tid==='classic'){C.mt='classic';C.m={id:'classic',name:'Classic Obsidian',capabilities:{...CC}};return;}
  if(st?.themeManifest?.id===tid){C.mt=tid;C.m=st.themeManifest;return;}
  if(typeof x?.callDock==='function'&&C.mt!==tid&&C.mp!==tid){C.mp=tid;void Promise.resolve(x.callDock('dlc-theme-manifest',{themeId:tid})).then((r)=>{if(C.mp===tid)C.mp='';if(r?.ok&&r.manifest){C.mt=tid;C.m=r.manifest;if(st)st.themeManifest=r.manifest;x.refresh?.();}},()=>{if(C.mp===tid)C.mp='';});}
};
const mFnt=(x,K,M,df,k,cur,l,ph)=>{
  let last=String(cur||'');const sv=tx(x,'dock.common.save');
  const ip=M(x,'input',{type:'text',class:'prism-input is-full',value:last,placeholder:ph,maxlength:'160',autocomplete:'off',spellcheck:'false','data-testid':`prism-dock-${k}-input`});
  const ub=M(x,'span',{class:'micro-badge is-warn',text:tx(x,'inputUnsaved'),hidden:true,'data-testid':`prism-dock-${k}-unsaved`});
  const bt=M(x,'button',{type:'button',class:'btn-subtle',text:sv,title:`${sv} (Ctrl+S)`,'data-testid':`prism-dock-${k}-apply`});
  const isD=()=>String(ip.value||'').trim().slice(0,160)!==last,syD=()=>{const d=isD();ub.hidden=!d;bt.className=d?'btn-primary':'btn-subtle';},go=()=>{const n=String(ip.value||'').trim().slice(0,160);if(n!==last){last=n;syD();void pt(x,{[k]:n});}};
  if(typeof x?.registerDirtyGuard==='function'){const u=x.registerDirtyGuard('appearance',isD);x.onTabCleanup?.(u);}
  ip.addEventListener('input',syD);ip.addEventListener('blur',go);ip.addEventListener('keydown',(e)=>{if(!e?.isComposing&&e?.keyCode!==229&&(((e?.ctrlKey||e?.metaKey)&&String(e?.key||'').toLowerCase()==='s')||e?.key==='Enter')){e.preventDefault?.();go();}});bt.addEventListener('click',go);
  const rb=K.resetButton?K.resetButton(x,{key:k,defaultValue:df[k],value:last}):/* CH20_ELIDE_START */x.renderResetDot?.(k,df[k])/* CH20_ELIDE_END */;
  return M(x,'div',{class:'ctrl-row is-stacked','data-prism-control':k,'data-testid':`prism-dock-ctrl-${k}`},[M(x,'div',{class:'ctrl-label-wrap'},[M(x,'div',{class:'ctrl-label-line'},[M(x,'span',{class:'ctrl-label',text:l}),rb])]),M(x,'div',{style:'display:flex;flex-direction:column;gap:5px;width:100%'},[M(x,'div',{style:'display:flex;gap:6px;width:100%'},[ip,bt]),M(x,'div',{class:'dock-unsaved-bar'},[ub,M(x,'span',{class:'dock-muted',text:'Ctrl+S'})])])]);
};
function render(ct,x){
  const K=gK(x);if(!ct||!x||!K)return;K.clr(ct);
  const M=K.mk,cfg=gC(x),df=dF(x),t=(k)=>tx(x,k),o=(k)=>t('ao.'+k),wp=isW(x),rT=rTh(x,cfg),tid=vO(cfg,'themeId',df)||'classic',mf=gMf(x,tid);
  const pf=vO(cfg,'performanceMode',df)==='performance',mo=vO(cfg,'motionLevel',df)==='off',ho=vO(cfg,'homeLayout',df)==='off',at=(k)=>({'data-testid':`prism-dock-ctrl-${k}`,'data-prism-key':k});
  const sR=(k,lk,sp,dk,oh,sc)=>K.segmentRow(x,{key:k,title:t(lk),desc:dk?t(dk):'',overrideHint:oh||'',value:vO(cfg,k,df),defaultValue:df[k],...(sc?{segClass:sc}:null),attrs:at(k),options:sp.split(' ').map((p)=>{const[v,a]=p.split(':');return[v,a?a[0]==='@'?a.slice(1):o(a):o(v)];}),onChange:(v)=>void pt(x,{[k]:v})});
  const sRT=(k,lk,ops,val,dk,sc)=>K.segmentRow(x,{key:k,title:t(lk),desc:dk?t(dk):'',value:val,defaultValue:df[k],...(sc?{segClass:sc}:null),attrs:at(k),options:ops.map(([v,tk])=>[v,t(tk)]),onChange:(v)=>void pt(x,{[k]:v})});
  const wR=(k,lk,oh,dk)=>K.toggleRow(x,{key:k,title:t(lk),desc:dk?t(dk):'',checked:!!vO(cfg,k,df),defaultValue:df[k],overrideHint:oh||'',attrs:at(k),onChange:(v)=>void pt(x,{[k]:v})});
  const sel=(k,lk,v,its,onP)=>K.selectRow(x,{key:k,title:t(lk),value:v,defaultValue:df[k],options:its,attrs:at(k),onChange:onP||((n)=>void pt(x,{[k]:n}))});
  const grp=(id,tk,ch)=>{const ks=ch.filter(Boolean);return ks.length?K.section(x,{id,title:t(tk),children:ks}):null;};
  const mOv=(h)=>h&&ho?t('ovHomeOff'):(mo?t('ovMotion'):(pf?t('ovPerf'):''));
  syA(x,tid);
  const runD=(b,act,onOk,er)=>{if(b.disabled)return;const fail=(e)=>x.showHumanError?x.showHumanError(e||{code:er}):/* CH20_ELIDE_START */x.toast?.(t('statusOffline'),'err')/* CH20_ELIDE_END */;if(typeof x.callDock!=='function'){fail();return;}b.disabled=true;let pr;try{pr=Promise.resolve(x.callDock(act,{}));}catch(e){pr=Promise.reject(e);}void pr.then((r)=>{b.disabled=false;onOk(r,fail);},(e)=>{b.disabled=false;fail(e);});};
  const en=gEN(x);let zR=null;
  if(en){
    const fZ=(v)=>{const n=+v;return`${Number.isFinite(n)&&n>0?Math.round(n*100):100}%`;},zB=(cl,s,al,id)=>M(x,'button',{type:'button',class:cl,text:s,...(al?{'aria-label':al}:null),'data-testid':id});
    const zO=zB('dock-zoom-btn','\u2212','Zoom Out','prism-host-zoom-out'),zV=zB('dock-zoom-btn dock-zoom-val','100%',0,'prism-host-zoom-reset'),zI=zB('dock-zoom-btn','+','Zoom In','prism-host-zoom-in');
    zV.title=t('btnResetDefault');
    const w=gW(x),zT=new Set(),clT=()=>{for(const id of zT)clearTimeout(id);zT.clear();};let zDead=0;
    const setZ=(v)=>{if(zDead)return;const s=fZ(v);if(zV.textContent!==s)zV.textContent=s;};
    const rd=()=>{if(zDead)return;try{const v=en.getZoomLevel();v?.then?void v.then(setZ,()=>{}):setZ(v);}catch{}};
    const sc=()=>{clT();for(const ms of[60,200]){const id=setTimeout(()=>{zT.delete(id);rd();},ms);zT.add(id);}};
    const ac=(fn)=>{try{const r=fn();if(r?.then)void r.then(()=>{rd();sc();},()=>{rd();sc();});else{rd();sc();}}catch{}};
    const onRz=()=>rd();
    w?.addEventListener?.('resize',onRz);
    x.onTabCleanup?.(()=>{zDead=1;clT();w?.removeEventListener?.('resize',onRz);});
    zO.addEventListener('click',()=>ac(()=>en.zoomOut()));zV.addEventListener('click',()=>ac(()=>en.resetZoom()));zI.addEventListener('click',()=>ac(()=>en.zoomIn()));rd();
    zR=M(x,'div',{class:'ctrl-row','data-prism-control':'hostZoom','data-testid':'prism-dock-ctrl-hostZoom'},[M(x,'div',{class:'ctrl-label-wrap'},[M(x,'div',{class:'ctrl-label-line'},[M(x,'span',{class:'ctrl-label',text:t('appZoom')})])]),M(x,'div',{class:'ctrl-action'},[M(x,'div',{class:'dock-zoom-bar',role:'group','aria-label':t('appZoom')},[zO,zV,zI])])]);
  }
  const sp=gSp(x);
  const mkDrawer=(num,foldId,secId,title,sumTxt,ch,testId,defaultOpen)=>{
    const ks=ch.filter(Boolean);if(!ks.length)return null;
    if(sp?.renderDrawer)return sp.renderDrawer(x,{num,foldId,sectionId:secId,title,summary:sumTxt,children:ks,testId,open:!!defaultOpen});
    return(/* CH20_ELIDE_START */(()=>{
      const atD={'data-dock-fold':foldId,'data-dock-section':secId,...(defaultOpen?{open:''}:null),...(testId?{'data-testid':testId}:null)};
      const det=M(x,'details',{class:'prism-fold swiss-drawer',attrs:atD},[
        M(x,'summary',{class:'prism-fold-summary'},[
          M(x,'span',{class:'swiss-drawer-title'},[M(x,'span',{class:'swiss-idx-num',text:num}),M(x,'span',{text:`/ ${title}`})]),
          M(x,'span',{class:'swiss-drawer-right'},[sumTxt?M(x,'span',{class:'swiss-drawer-sum',text:sumTxt}):null,M(x,'span',{class:'prism-fold-chevron',text:'\u25be','aria-hidden':'true'})].filter(Boolean)),
        ]),
        M(x,'div',{class:'prism-fold-body'},ks),
      ]);
      if(defaultOpen&&det)det.open=true;
      return det;
    })()/* CH20_ELIDE_END */)||null;
  };
  const bubV=vO(cfg,'userBubbleStyle',df),radV=nRad(vO(cfg,'composerRadius',df)),rimV=nRim(vO(cfg,'composerPrismRim',df)),cOn=!!vO(cfg,'composerRestyle',df);
  const bubRow=sR('userBubbleStyle','appUserBubbleStyle','classic tinted prism aura','appUserBubbleStyleDesc','','seg-group is-row-4');
  const fxSty=vO(cfg,'ambientGlowStyle',df),fxOn=fxSty==='ascii'&&vO(cfg,'ambientIntensity',df)!=='0';
  const fxCol=vO(cfg,'ambientGlowColor',df),fxHex=String(vO(cfg,'ambientGlowCustomHex',df)||'#7c3aed');
  const fxH=String(vO(cfg,'ambientGlowHeight',df)||'0.2'),fxCs=vO(cfg,'ambientGlowCellSize',df),fxDen=vO(cfg,'ambientGlowDensity',df),fxSpd=vO(cfg,'ambientGlowSpeed',df),fxBurst=vO(cfg,'ambientGlowClickBurst',df)!=='off';
  const fxSync=(p)=>{try{gW(x)?.__agPrismAmbientFx?.sync?.(p);}catch{}};
  const fxColOpts=[['auto',o('auto')],['violet',o('glowViolet')],['atmosphere',o('glowAtmosphere')],['cyber',o('glowCyber')],['sunset',o('glowSunset')],['aurora',o('glowAurora')],['plasma',o('glowPlasma')],['mono',o('mono')],['follow',o('follow')],['custom',o('custom')]];
  const fxHexIn=M(x,'input',{type:'color',value:/^#[0-9a-f]{6}$/i.test(fxHex)?fxHex:'#7c3aed',attrs:{'aria-label':t('appAmbientGlowHex'),'data-testid':'prism-dock-ambientGlowCustomHex'}});
  if(fxHexIn){
    fxHexIn.style.cssText='width:34px;height:22px;padding:0;border:1px solid rgba(255,255,255,.22);border-radius:6px;background:transparent;cursor:pointer;';
    fxHexIn.addEventListener('input',()=>{const h=String(fxHexIn.value||'').trim();if(/^#[0-9a-f]{6}$/i.test(h))fxSync({ambientGlowColor:'custom',ambientGlowCustomHex:h});});
    fxHexIn.addEventListener('change',()=>{const h=String(fxHexIn.value||'').trim();if(/^#[0-9a-f]{6}$/i.test(h)){fxSync({ambientGlowColor:'custom',ambientGlowCustomHex:h});void pt(x,{ambientGlowColor:'custom',ambientGlowCustomHex:h});}});
  }
  const fxHexRow=M(x,'div',{class:'ctrl-row','data-prism-control':'ambientGlowCustomHex','data-testid':'prism-dock-ctrl-ambientGlowCustomHex'},[
    M(x,'div',{class:'ctrl-label-wrap'},[M(x,'span',{class:'ctrl-label',text:t('appAmbientGlowHex')})]),
    M(x,'div',{class:'ctrl-action'},[fxHexIn]),
  ].filter(Boolean));
  if(fxHexRow?.style)fxHexRow.style.display=fxCol==='custom'?'':'none';
  const fxSub=subBox(x,M,'ambientGlowFx',!fxOn,[
    K.selectRow(x,{key:'ambientGlowColor',title:t('appAmbientGlowColor'),value:fxCol,defaultValue:df.ambientGlowColor,options:fxColOpts,attrs:at('ambientGlowColor'),onChange:(n)=>{if(fxHexRow?.style)fxHexRow.style.display=n==='custom'?'':'none';fxSync({ambientGlowColor:n});void pt(x,{ambientGlowColor:n});},onReset:()=>{if(fxHexRow?.style)fxHexRow.style.display='none';fxSync({ambientGlowColor:df.ambientGlowColor});void pt(x,{ambientGlowColor:df.ambientGlowColor});}}),
    fxHexRow,
    K.segmentRow(x,{key:'ambientGlowHeight',title:t('appAmbientGlowHeight'),value:fxH,defaultValue:df.ambientGlowHeight,segClass:'seg-group is-row-5',attrs:at('ambientGlowHeight'),options:[['0.15','15%'],['0.2','20%'],['0.3','30%'],['0.45','45%'],['0.6','60%']],onChange:(v)=>{fxSync({ambientGlowHeight:v});void pt(x,{ambientGlowHeight:v});},onReset:()=>{fxSync({ambientGlowHeight:df.ambientGlowHeight});void pt(x,{ambientGlowHeight:df.ambientGlowHeight});}}),
    K.segmentRow(x,{key:'ambientGlowCellSize',title:t('appAmbientGlowCell'),value:fxCs,defaultValue:df.ambientGlowCellSize,segClass:'seg-group is-row-5',attrs:at('ambientGlowCellSize'),options:[['6','6px'],['8','8px'],['9','9px'],['12','12px'],['15','15px']],onChange:(v)=>{fxSync({ambientGlowCellSize:v});void pt(x,{ambientGlowCellSize:v});},onReset:()=>{fxSync({ambientGlowCellSize:df.ambientGlowCellSize});void pt(x,{ambientGlowCellSize:df.ambientGlowCellSize});}}),
    K.segmentRow(x,{key:'ambientGlowDensity',title:t('appAmbientGlowDensity'),value:fxDen,defaultValue:df.ambientGlowDensity,segClass:'seg-group is-row-4',attrs:at('ambientGlowDensity'),options:[['0.4','40%'],['0.65','65%'],['0.85','85%'],['1','100%']],onChange:(v)=>{fxSync({ambientGlowDensity:v});void pt(x,{ambientGlowDensity:v});},onReset:()=>{fxSync({ambientGlowDensity:df.ambientGlowDensity});void pt(x,{ambientGlowDensity:df.ambientGlowDensity});}}),
    K.segmentRow(x,{key:'ambientGlowSpeed',title:t('appAmbientGlowSpeed'),value:fxSpd,defaultValue:df.ambientGlowSpeed,segClass:'seg-group is-row-5',attrs:at('ambientGlowSpeed'),options:[['0','0x'],['0.25','0.25x'],['0.5','0.5x'],['1','1x'],['1.5','1.5x']],onChange:(v)=>{fxSync({ambientGlowSpeed:v});void pt(x,{ambientGlowSpeed:v});},onReset:()=>{fxSync({ambientGlowSpeed:df.ambientGlowSpeed});void pt(x,{ambientGlowSpeed:df.ambientGlowSpeed});}}),
    K.toggleRow(x,{key:'ambientGlowClickBurst',title:t('appAmbientGlowBurst'),desc:t('appAmbientGlowBurstDesc'),checked:fxBurst,defaultValue:'on',attrs:at('ambientGlowClickBurst'),onChange:(v)=>{const nv=v?'on':'off';fxSync({ambientGlowClickBurst:nv});void pt(x,{ambientGlowClickBurst:nv});},onReset:()=>{fxSync({ambientGlowClickBurst:df.ambientGlowClickBurst});void pt(x,{ambientGlowClickBurst:df.ambientGlowClickBurst});}}),
  ]);
  const fxStyleRow=K.segmentRow(x,{key:'ambientGlowStyle',title:t('appAmbientGlowStyle'),value:fxSty,defaultValue:df.ambientGlowStyle,segClass:'seg-group is-row-2',attrs:at('ambientGlowStyle'),options:[['aura',o('glowAura')],['ascii','ASCII']],onChange:(v)=>{const on=v==='ascii'&&vO(cfg,'ambientIntensity',df)!=='0';sCol(fxSub,!on);fxSync({ambientGlowStyle:v});void pt(x,{ambientGlowStyle:v});},onReset:()=>{const on=df.ambientGlowStyle==='ascii'&&vO(cfg,'ambientIntensity',df)!=='0';sCol(fxSub,!on);fxSync({ambientGlowStyle:df.ambientGlowStyle});void pt(x,{ambientGlowStyle:df.ambientGlowStyle});}});
  const ambRow=K.segmentRow(x,{key:'ambientIntensity',title:t('appAmbient'),value:vO(cfg,'ambientIntensity',df),defaultValue:df.ambientIntensity,segClass:'seg-group is-row-4',attrs:at('ambientIntensity'),options:[['0','0%'],['35','35%'],['70','70%'],['100','100%']],onChange:(v)=>{const on=vO(cfg,'ambientGlowStyle',df)==='ascii'&&v!=='0';sCol(fxSub,!on);fxSync({ambientIntensity:v});void pt(x,{ambientIntensity:v});},onReset:()=>{const on=vO(cfg,'ambientGlowStyle',df)==='ascii'&&df.ambientIntensity!=='0';sCol(fxSub,!on);fxSync({ambientIntensity:df.ambientIntensity});void pt(x,{ambientIntensity:df.ambientIntensity});}});
  const matchPreset=(spec)=>Object.entries(spec).every(([k,v])=>vO(cfg,k,df)===v);
  const actPreset=Object.keys(SCENE_PRESETS).find((id)=>matchPreset(SCENE_PRESETS[id]))||'';
  const presetRow=M(x,'div',{class:'ctrl-row is-stacked','data-prism-control':'scenePreset','data-field-id':'scenePreset','data-testid':'prism-dock-ctrl-scenePreset'},[
    M(x,'div',{class:'ctrl-label-wrap'},[M(x,'div',{class:'ctrl-label-line'},[M(x,'span',{class:'ctrl-label',text:t('appScenePreset')})])]),
    M(x,'div',{class:'dock-btn-row',role:'group','aria-label':t('appScenePreset')},[['ultra','appPresetUltra'],['focus','appPresetFocus'],['eco','appPresetEco']].map(([pid,lk])=>M(x,'button',{type:'button',class:'dock-btn dock-btn-sm'+(actPreset===pid?' dock-btn-primary is-active':''),text:t(lk),'aria-pressed':actPreset===pid?'true':'false','data-dock-action':'scene-preset','data-scene-preset':pid,'data-testid':`prism-dock-preset-${pid}`,on:{click:()=>void pt(x,{...SCENE_PRESETS[pid]})}}))),
  ]);
  const fxColLbl=fxColOpts.find(([k])=>k===fxCol)?.[1]||o('auto');
  const fxSum=fxSty==='ascii'?`ASCII \u00b7 ${fxColLbl}`:o('glowAura');
  const fxFold=M(x,'details',{class:'dock-fold','data-dock-fold':'appearance-glow-detail','data-dock-section':'appearance-glow-detail','data-testid':'prism-dock-glow-detail-fold'},[
    M(x,'summary',{class:'dock-fold-summary'},[
      M(x,'span',{text:t('appGlowDetail')==='appGlowDetail'?t('appAmbientGlowStyle'):t('appGlowDetail')}),
      M(x,'span',{class:'swiss-drawer-right'},[M(x,'span',{class:'swiss-drawer-sum',text:fxSum}),M(x,'span',{class:'prism-fold-chevron',text:'\u25be','aria-hidden':'true'})]),
    ]),
    M(x,'div',{class:'dock-fold-body'},[fxStyleRow,fxSub]),
  ]);
  const g1=K.section(x,{id:'appearance-theme',className:'dock-group is-spacious',title:`01 / ${t('swSecCoreApp')||t('appGrpTheme')}`,children:[
    presetRow,
    K.segmentRow(x,{key:'themeOverride',title:t('appThemeMode'),value:vO(cfg,'themeOverride',df),defaultValue:df.themeOverride,attrs:at('themeOverride'),options:[['auto',t('appThemeAuto')],['dark',t('appThemeDark')],['light',t('appThemeLight')]],onChange:(v)=>void sTM(x,v),onReset:()=>void sTM(x,df.themeOverride)}),
    zR,
    ambRow,
    fxFold,
  ].filter(Boolean)});
  const cRadR=sRT('composerRadius','wsComposerRadius',Object.entries(RAD_LBL),radV,'','seg-group is-row-5');
  const prRimR=sRT('composerPrismRim','wsComposerPrismRim',[['on','wsPrismRimOn'],['accent','wsPrismRimAccent'],['silver','wsPrismRimSilver'],['off','ao.off']],rimV,'','seg-group is-row-4');
  const phR=sRT('placeholderStyle','wsPlaceholderStyle',[['studio','wsStudio'],['host','wsHost']],vO(cfg,'placeholderStyle',df)==='host'?'host':'studio');
  sDis(cRadR,!cOn);sDis(prRimR,!cOn);sDis(phR,!cOn);
  const compSub=subBox(x,M,'composerVisual',!cOn,[cRadR,prRimR,phR]);
  const compRow=K.toggleRow(x,{key:'composerRestyle',title:t('wsComposerRestyle'),checked:cOn,defaultValue:df.composerRestyle,attrs:at('composerRestyle'),onChange:(v)=>{sCol(compSub,!v);sDis(cRadR,!v);sDis(prRimR,!v);sDis(phR,!v);void pt(x,{composerRestyle:v});}});
  const g2=mkDrawer('02','appearance-optics','appearance-atmosphere',t('appSecChatSurface')||t('modTitleVisualAccents'),`${o(bubV)} · ${t(RAD_LBL[radV])}`,[
    bubRow,
    compRow,compSub,
    sR('permissionIconTone','appPermissionIconTone','off duotone','appPermissionIconToneDesc'),
    sR('spinnerTone','appSpinnerTone','classic camp','appSpinnerToneDesc'),
    wR('titlebarIconBlend','appTitlebarIconBlend','','appTitlebarIconBlendDesc'),
  ]);
  const glowOpts=[['follow',o('follow')],['prism',o('glowPrism')],['rainbow',o('glowRainbow')],['cyber',o('glowCyber')],['sunset',o('glowSunset')],['aurora',o('glowAurora')],['plasma',o('glowPlasma')],['mono',o('mono')]];
  const hlV=vO(cfg,'homeLayout',df),glC=vO(cfg,'homeGlowColor',df),glLbl=glowOpts.find(([k])=>k===glC)?.[1]||o('follow');
  const g3=mkDrawer('03','appearance-home','appearance-home',t('appSecHome')||t('appHomeLayout'),`${o(hlV)} · ${glLbl}`,[
    sR('homeLayout','appHomeLayout','studio classic off'),
    wR('homeUsagePanel','appHomeUsagePanel',ho?t('ovHomeOff'):'','appHomeUsagePanelDesc'),
    wR('homeGlow','appHomeGlow',mOv(1)),
    sel('homeGlowColor','appHomeGlowColor',glC,glowOpts),
    wR('homeRipple','appHomeRipple',mOv(1)),
  ]);
  const uf=vO(cfg,'uiFont',df),cf=vO(cfg,'chatFont',df),kf=vO(cfg,'codeFont',df),tf=vO(cfg,'terminalFont',df),fO=(ls)=>[['default',o('def')],...ls,['custom',o('custom')]],sfO=fO([['system-sans',o('sysSans')],['noto-sans','Noto Sans'],['inter','Inter'],['harmony','HarmonyOS Sans']]);
  const cF=(k,ph)=>mFnt(x,K,M,df,k,vO(cfg,k,df),t('app'+k[0].toUpperCase()+k.slice(1)),ph);
  const cAct=(act,tid0,lk,ok)=>{const b=M(x,'button',{type:'button',class:'btn-subtle dock-btn-sm',text:t(lk),'data-dock-action':act,'data-testid':tid0});b.addEventListener('click',()=>runD(b,act,(r,fail)=>{if(r&&r.ok!==false)x.toast?.(t(ok),'ok');else fail(r);},'host_bridge_unavailable'));return b;};
  const cssOn=vO(cfg,'customCss',df)==='on',caOn=cssOn||uf!=='default'||tf!=='default';
  const cssRow=K.toggleRow(x,{key:'customCss',title:t('appCustomCss'),desc:t('appCustomCssDesc'),checked:cssOn,defaultValue:'off',attrs:at('customCss'),onChange:(v)=>void pt(x,{customCss:v?'on':'off'}),onReset:()=>void pt(x,{customCss:'off'})});
  const cssActs=M(x,'div',{class:'dock-btn-row','data-prism-control':'customCssActions','data-testid':'prism-dock-customCss-actions'},[cAct('custom-css-open','prism-custom-css-open','appCustomCssOpen','appCustomCssOpened'),cAct('custom-css-create-template','prism-custom-css-template','appCustomCssTemplate','appCustomCssTemplated'),cAct('custom-css-reload','prism-custom-css-reload','appCustomCssReload','appCustomCssReloaded')]);
  const caSub=subBox(x,M,'customAssets',!caOn,[sel('uiFont','appUiFont',uf,sfO),uf==='custom'?cF('uiFontCustom','"Inter", "MiSans", "PingFang SC"'):null,sel('terminalFont','appTerminalFont',tf,fO([['jetbrains','JetBrains Mono'],['cascadia','Cascadia Code'],['sfmono','SF Mono'],['nerd-mono',o('nerdMono')]])),tf==='custom'?cF('terminalFontCustom','"JetBrainsMono Nerd Font Mono", "Cascadia Code"'):null,cssRow,cssActs]);
  const caRow=K.toggleRow(x,{key:'customAssets',fieldId:'customAssets',title:t('modTitleCustomAssets'),desc:t('modDescCustomAssets'),checked:caOn,reset:false,attrs:at('customAssets'),onChange:(nx)=>{if(!nx){if(cssOn||uf!=='default'||tf!=='default')C.ca={customCss:cssOn?'on':'off',uiFont:uf,terminalFont:tf};sCol(caSub,1);void pt(x,{customCss:'off',uiFont:'default',terminalFont:'default'});return;}const m=C.ca&&(C.ca.customCss==='on'||C.ca.uiFont!=='default'||C.ca.terminalFont!=='default')?C.ca:{customCss:'on'};sCol(caSub,0);void pt(x,m);}});
  const curFs=vO(cfg,'uiFontSize',df),curFw=vO(cfg,'chatFontWeight',df),ligOn=!!vO(cfg,'codeLigatures',df);
  const typoSum=`${curFs==='default'?o('def'):curFs} \u00b7 ${ligOn?t('wsOn','On'):t('wsOff','Off')}`;
  const typePlate=sp?.renderTypeSpecimen?sp.renderTypeSpecimen(x,{uiFontSize:curFs,chatFontWeight:curFw,ligatures:ligOn}):null;
  const g4=mkDrawer('04','appearance-type','appearance-typo',t('swSecType')||t('appGrpTypo'),typoSum,[sR('uiFontSize','appUiFontSize','default:def 12px:@12px 14px:@14px 16px:@16px 18px:@18px','','','seg-group is-row-5'),sR('chatFontWeight','appChatFontWeight','standard:std medium:fwMed','appChatFontWeightDesc'),sel('chatFont','appChatFont',cf,sfO),cf==='custom'?cF('chatFontCustom','"Inter", "Noto Sans"'):null,sel('codeFont','appCodeFont',kf,fO([['jetbrains','JetBrains Mono'],['cascadia','Cascadia Code'],['sfmono','SF Mono']])),kf==='custom'?cF('codeFontCustom','"JetBrains Mono", "Fira Code"'):null,wR('codeLigatures','appCodeLigatures'),caRow,caSub,typePlate]);
  const bsRow=K.toggleRow(x,{key:'batterySaver',title:t('appBatterySaver'),desc:t('appBatterySaverDesc'),checked:vO(cfg,'batterySaver',df)==='on',defaultValue:'off',attrs:at('batterySaver'),onChange:(v)=>void pt(x,{batterySaver:v?'on':'off'}),onReset:()=>void pt(x,{batterySaver:'off'})});
  const curPerf=vO(cfg,'performanceMode',df),curFps=vO(cfg,'targetFps',df);
  const advSum=`${o(curPerf==='balanced'?'bal':(curPerf==='performance'?'perf':'qual'))} \u00b7 ${curFps==='native'?o('native'):curFps+'Hz'}`;
  const g5=mkDrawer('05','appearance-advanced','appearance-advanced',t('appGrpMotion'),advSum,[
    sR('motionLevel','appMotionLevel','off subtle standard:std ultra','','','seg-group is-row-4'),
    sR('convRipple','appConvRipple','off subtle medium:med full','',mOv(0),'seg-group is-row-4'),
    sR('performanceMode','appPerfMode','balanced:bal performance:perf quality:qual'),
    sR('targetFps','appTargetFps','60:@60 120:@120 180:@180 native','',pf&&curFps!=='60'?t('ovPerfFps'):'','seg-group is-row-4'),
    bsRow,
    wR('ignoreReducedMotion','appIgnoreReducedMotion',mo?t('ovMotion'):''),
    K.toggleRow(x,{key:'hostAccent',title:t('appHostAccent'),desc:t('appHostAccentDesc'),checked:vO(cfg,'hostAccent',df)==='on',defaultValue:'off',attrs:at('hostAccent'),onChange:(v)=>void pt(x,{hostAccent:v?'on':'off'}),onReset:()=>void pt(x,{hostAccent:'off'})}),
    K.toggleRow(x,{key:'convTextColor',title:t('appConvTextColor'),desc:t('appConvTextColorDesc'),checked:vO(cfg,'convTextColor',df)!=='off',defaultValue:'on',attrs:at('convTextColor'),onChange:(v)=>void pt(x,{convTextColor:v?'on':'off'}),onReset:()=>void pt(x,{convTextColor:'on'})}),
  ], 'prism-dock-appearance-advanced');
  for(const n of[g1,g2,g3,g4,g5])if(n)ct.appendChild(n);
  const wEv=gW(x);
  if(typeof wEv?.addEventListener==='function'){
    const onMot=(ev)=>{const lv=String(ev?.detail?.motionLevel||'').trim().toLowerCase();if(!MV.has(lv)||vO(gC(x),'motionLevel',dF(x))===lv)return;if(x.state?.config&&typeof x.state.config==='object')x.state.config.motionLevel=lv;if(!x.state?.activeTab||x.state.activeTab==='appearance')x.refresh?.({preserveScroll:true});};
    try{wEv.addEventListener('ag-br:motion-change',onMot);x.onTabCleanup?.(()=>{try{wEv.removeEventListener('ag-br:motion-change',onMot);}catch{}});}catch{}
  }
}
const SIDS=['appearance-theme','appearance-atmosphere','appearance-home','appearance-typo','appearance-custom-assets','appearance-advanced'];
const SRCH='scenePreset|0|appScenePreset|scene preset ultra focus eco performance power;themeOverride|0|appThemeMode|dark light auto;hostZoom|0|appZoom|zoom scale;ambientIntensity|0|appAmbient|glow ambient;ambientGlowStyle|0|appAmbientGlowStyle|glow aura ascii gradient;ambientGlowColor|0|appAmbientGlowColor|palette color violet atmosphere cyber;ambientGlowHeight|0|appAmbientGlowHeight|height ascii rise;ambientGlowCellSize|0|appAmbientGlowCell|cell size ascii;ambientGlowDensity|0|appAmbientGlowDensity|density ascii;ambientGlowSpeed|0|appAmbientGlowSpeed|speed ascii;ambientGlowClickBurst|0|appAmbientGlowBurst|click burst ripple wave ascii;userBubbleStyle|1|appUserBubbleStyle|bubble tinted translucent prism aura;composerRestyle|1|wsComposerRestyle|composer input restyle;composerRadius|1|wsComposerRadius|composer input border radius corner sharp medium round pill;composerPrismRim|1|wsComposerPrismRim|composer input rainbow accent silver glass prism rim hover edge glow;placeholderStyle|1|wsPlaceholderStyle|placeholder prompt;permissionIconTone|1|appPermissionIconTone|permission icon duotone;spinnerTone|1|appSpinnerTone|spinner loading ring cancel stop tone camp model color;titlebarIconBlend|1|appTitlebarIconBlend|titlebar extension icon blend monochrome hover muted;homeLayout|2|appHomeLayout|studio classic;homeUsagePanel|2|appHomeUsagePanel|home usage stats panel heatmap greeting wallpaper hide;homeGlow|2|appHomeGlow|glow;homeGlowColor|2|appHomeGlowColor|glow horizon color spectrum rainbow cyber sunset aurora plasma accent;homeRipple|2|appHomeRipple|ripple;uiFontSize|3|appUiFontSize|font size 12px 14px 16px 18px;chatFontWeight|3|appChatFontWeight|font weight medium bold thin 350 400 450;chatFont|3|appChatFont|font;chatFontCustom|3|appChatFontCustom|font custom;codeFont|3|appCodeFont|font mono;codeFontCustom|3|appCodeFontCustom|font custom;codeLigatures|3|appCodeLigatures|font ligatures;customAssets|4|modTitleCustomAssets|custom assets fonts css stylesheet;uiFont|4|appUiFont|ui font global sans;uiFontCustom|4|appUiFontCustom|ui font custom;terminalFont|4|appTerminalFont|terminal xterm font mono;terminalFontCustom|4|appTerminalFontCustom|terminal xterm font custom;customCss|4|appCustomCss|custom css stylesheet override;motionLevel|5|appMotionLevel|animation;convRipple|5|appConvRipple|ripple;performanceMode|5|appPerfMode|balanced quality;targetFps|5|appTargetFps|fps 60 120 180;batterySaver|5|appBatterySaver|battery power unplugged ac eco performance saver;ignoreReducedMotion|5|appIgnoreReducedMotion|motion;hostAccent|5|appHostAccent|host theme accent primary link color preserve eva green;convTextColor|5|appConvTextColor|conversation text link foreground color override system host theme eva'.split(';');
function getSearchItems(x){
  const secs=['swSecCoreApp','appSecChatSurface','appSecHome','swSecType','modTitleCustomAssets','appGrpMotion'].map((k)=>tx(x,k)),cfg=gC(x),df=dF(x);
  const compOff=!vO(cfg,'composerRestyle',df);
  const caOff=vO(cfg,'customCss',df)!=='on'&&vO(cfg,'uiFont',df)==='default'&&vO(cfg,'terminalFont',df)==='default';
  const col={composerRadius:compOff,composerPrismRim:compOff,placeholderStyle:compOff,uiFont:caOff,uiFontCustom:caOff,terminalFont:caOff,terminalFontCustom:caOff,customCss:caOff};
  const hd={hostZoom:!gEN(x),uiFontCustom:vO(cfg,'uiFont',df)!=='custom',chatFontCustom:vO(cfg,'chatFont',df)!=='custom',codeFontCustom:vO(cfg,'codeFont',df)!=='custom',terminalFontCustom:vO(cfg,'terminalFont',df)!=='custom'};
  return SRCH.map((r)=>r.split('|')).filter(([k])=>!hd[k]).map(([k,i,tk,kw])=>{const l=tx(x,tk);return{id:`appearance:${k}`,key:k,fieldId:k,tab:'appearance',sectionId:SIDS[+i],section:SIDS[+i],sectionLabel:secs[+i],title:l,label:l,collapsed:!!col[k],keywords:kw.split(' ')};});
}
const mod={render,getSearchItems};G.__agPrismDockModules=G.__agPrismDockModules||{};G.__agPrismDockModules.appearance=mod;
if(typeof module==='object'&&module&&module.exports)module.exports=mod;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this);
