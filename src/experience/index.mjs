// Adapter between the site's request handler and the portable experience engine
// (Resources publication, Pricing and Experience pages). Pages render on the server;
// anything that would need storage is refused plainly until a store is configured.
import {handleResources,renderPricingPages,renderWorkPages,memoryStore,seedData,outboxMailer} from './engine.mjs';
import {header,footer} from '../render.mjs';

// Read-only seed store: reading works everywhere; every write answers 503 "not available yet".
const store=memoryStore(seedData(),{readOnly:true});
const mailer=outboxMailer();
const shell=()=>({header:header(false),footer:footer()});
const ownsPage=p=>p==='/experience'||p==='/experience/companies'||p==='/job-simulations'||p==='/challenges'||p==='/projects'||p==='/pricing'||p==='/pricing/checkout'||p==='/contact';

/** HTML for a page owned by the engine, or null so the caller falls through. */
export function experiencePage(path,params=new URLSearchParams()){
  if(!ownsPage(path))return null;
  const s=shell();
  return renderPricingPages(path,params,s,{preview:false})??renderWorkPages(path,params,s,{preview:false});
}

/** A full Response for the engine's own routes, or null. `siteSitemap` renders /sitemap.xml. */
export async function experienceResponse(request,siteSitemap){
  const u=new URL(request.url),p=u.pathname.replace(/\/$/,'')||'/';
  if(/^\/(api\/)?resources(\/|$)/.test(p)){
    return handleResources(request,{store,mailer,auth:null,shell:shell(),siteSitemap,limit:async()=>null});
  }
  if(request.method==='GET'||request.method==='HEAD'){
    const html=experiencePage(p,u.searchParams);
    if(html)return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  }
  return null;
}
