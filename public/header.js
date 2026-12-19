/* Shared accessible disclosure navigation. */
(() => {
 'use strict';
 const header=document.querySelector('.header.site-nav');
 if(!header)return;
 const mobile=header.querySelector('#mobilepanel'),toggle=header.querySelector('.mobile-toggle');
 const triggers=[...header.querySelectorAll('[data-menu]')],compact=matchMedia('(max-width:960px)');
 let active=null;
 function closeMenu(restore=false){
  if(!active)return;
  const {button,panel}=active;active=null;
  button.setAttribute('aria-expanded','false');panel.hidden=true;header.append(panel);
  if(restore)button.focus();
 }
 function closeMobile(restore=false){
  closeMenu();mobile.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open navigation');
  if(restore)toggle.focus();
 }
 for(const button of triggers)button.addEventListener('click',()=>{
  if(active?.button===button){closeMenu();return;}
  closeMenu();const panel=document.getElementById(button.getAttribute('aria-controls'));if(!panel)return;
  button.after(panel);panel.hidden=false;button.setAttribute('aria-expanded','true');active={button,panel};
 });
 toggle.addEventListener('click',()=>{
  if(!mobile.hidden){closeMobile(true);return;}
  closeMenu();mobile.hidden=false;toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','Close navigation');mobile.querySelector('[data-menu]')?.focus();
 });
 header.addEventListener('click',e=>{if(e.target.closest('a[href]'))closeMobile();});
 document.addEventListener('click',e=>{if(!header.contains(e.target))closeMobile();});
 document.addEventListener('focusin',e=>{if(!header.contains(e.target))closeMobile();});
 document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(active){e.preventDefault();closeMenu(true);}else if(!mobile.hidden){e.preventDefault();closeMobile(true);}});
 compact.addEventListener('change',()=>{
  const focused=document.activeElement,wasMobile=mobile.contains(focused)||focused===toggle,wasDesktop=header.querySelector('.navlinks').contains(focused),key=active?.button.dataset.menu||focused?.dataset?.menu;
  closeMobile();
  if(compact.matches&&wasDesktop)toggle.focus();
  else if(!compact.matches&&wasMobile)(triggers.find(b=>b.dataset.menu===key&&b.closest('.navlinks'))||triggers[0])?.focus();
 });
 document.addEventListener('pw:header-close',()=>closeMobile());
 const update=()=>header.toggleAttribute('data-scrolled',scrollY>8);update();addEventListener('scroll',update,{passive:true});

 // Cross-application session awareness & local dev wiring
 if(location.hostname==='127.0.0.1'){
  location.replace(location.href.replace('://127.0.0.1','://localhost'));
  return;
 }
 const isLocal=location.hostname==='localhost';
 const isAmplifyPreview=location.hostname.endsWith('.amplifyapp.com');
 const appOrigin=isLocal?'http://localhost:5173':isAmplifyPreview?'https://pathwisse-app.sudulaguntavishnufrom.workers.dev':'https://app.pathwisse.com';
 const apiOrigin=appOrigin;

 const actions=header.querySelector('.actions');
 const defaultAuthEls=actions?[...actions.querySelectorAll('.login,.header-start')]:[];
 header.querySelectorAll('a[href="/login"]').forEach(a=>{a.href=`${appOrigin}/auth/login`;});
 header.querySelectorAll('a[href="/signup"]').forEach(a=>{a.href=`${appOrigin}/auth/signup`;});
 const startBtn=header.querySelector('[data-start]');
 if(startBtn){
  startBtn.addEventListener('click',e=>{
   e.stopImmediatePropagation();
   location.assign(`${appOrigin}/auth/signup`);
  },true);
 }

 function showLoggedOut(){
  if(!actions)return;
  actions.querySelector('[data-pw-dashboard]')?.remove();
  for(const el of defaultAuthEls)el.hidden=false;
  if(mobile){
   const mDash=mobile.querySelector('[data-pw-dashboard-mobile]');
   if(mDash)mDash.remove();
   const mLogin=mobile.querySelector('a[href*="/login"],a[href*="/auth/login"]');
   if(mLogin)mLogin.hidden=false;
  }
 }

 async function syncSession(){
  try{
   const res=await fetch(`${apiOrigin}/api/v1/auth/session-status`,{method:'GET',credentials:'include'});
   if(!res.ok){showLoggedOut();return;}
   const data=await res.json();
   if(!data||!data.authenticated||!actions){showLoggedOut();return;}
   if(actions.querySelector('[data-pw-dashboard]'))return;
   const toggleBtn=actions.querySelector('.mobile-toggle');
   const pill=document.createElement('a');
   pill.href=`${appOrigin}/home`;
   pill.className='header-start';
   pill.setAttribute('data-pw-dashboard','1');
   if(data.displayName)pill.title=data.displayName;
   pill.style.cssText='display:inline-flex;align-items:center;gap:8px;text-decoration:none;';
   const badge=document.createElement('span');
   badge.textContent=data.avatarInitials||'PW';
   badge.style.cssText='display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:999px;background:rgba(255,255,255,0.2);font-size:11px;font-weight:700;';
   const label=document.createElement('span');
   label.textContent='Go to Dashboard';
   pill.append(badge,label);
   for(const el of defaultAuthEls)el.hidden=true;
   if(toggleBtn)actions.insertBefore(pill,toggleBtn);else actions.append(pill);
   if(mobile){
    const mLogin=mobile.querySelector('a[href*="/login"],a[href*="/auth/login"]');
    if(mLogin){
     mLogin.hidden=true;
     if(!mobile.querySelector('[data-pw-dashboard-mobile]')){
      const mDash=document.createElement('a');
      mDash.href=`${appOrigin}/home`;
      mDash.className='navitem';
      mDash.setAttribute('data-pw-dashboard-mobile','1');
      mDash.textContent='Go to Dashboard';
      mLogin.after(mDash);
     }
    }
   }
  }catch{
   showLoggedOut();
  }
 }
 syncSession();
 addEventListener('pageshow',syncSession);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncSession();});
})();
