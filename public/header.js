/* Shared accessible disclosure navigation. */
(() => {
 'use strict';
 const header=document.querySelector('.header.site-nav');
 if(!header)return;
 const mobile=header.querySelector('#mobilepanel'),toggle=header.querySelector('.mobile-toggle');
 const triggers=[...header.querySelectorAll('[data-menu]')],compact=matchMedia('(max-width:1000px)');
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
})();
