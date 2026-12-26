"use strict";
const BASE=new URL("./",self.location.href);
const CACHE="grito-art-pwa-final-1:"+BASE.pathname;
const SHELL=["./","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/favicon.svg","icons/badge.png"].map(p=>new URL(p,BASE).href);
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const c=await caches.open(CACHE);await c.addAll(SHELL);await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name!==CACHE&&(name.startsWith("grito-art-pwa-final-")&&name.endsWith(":"+BASE.pathname)||BASE.pathname==="/"&&name.startsWith("grito-art-pwa-v")))await caches.delete(name);
 await self.clients.claim();
})()));
// Static, scope-local shell only; no private API data or artwork is cached here.
self.addEventListener("fetch",event=>{
 const u=new URL(event.request.url);
 if(event.request.method!=="GET"||u.origin!==BASE.origin)return;
 const canonical=new URL(u.href);canonical.search="";canonical.hash="";
 const key=canonical.pathname===new URL("index.html",BASE).pathname?BASE.href:canonical.href;
 if(!SHELL.includes(key))return;
 event.respondWith((async()=>{
  const c=await caches.open(CACHE);
  try{const r=await fetch(event.request);if(r.ok&&!r.redirected)await c.put(key,r.clone());return r;}
  catch(e){const r=await c.match(key);if(r)return r;throw e;}
 })());
});
self.addEventListener("push",event=>{
 let d={};try{d=event.data?.json()||{}}catch{}
 const teste=d.teste===true;
 const id=typeof d.id==="string"&&/^[-\w]{1,80}$/.test(d.id)?d.id:"";
 const title=teste?"Grito.Art — teste de notificação":"Grito.Art — publicação pronta";
 const body=teste?"O alerta de teste chegou. Nenhuma pauta foi criada.":typeof d.mensagem==="string"?d.mensagem.slice(0,180)+"\nArte e legenda prontas para revisão.":"Arte e legenda prontas para revisão.";
 event.waitUntil(self.registration.showNotification(title,{body,icon:new URL("icons/icon-192.png",BASE).href,badge:new URL("icons/badge.png",BASE).href,tag:(teste?"teste-":"pauta-")+(id||"grito"),data:{teste,id},actions:[{action:"revisar",title:teste?"Abrir Grito.Art":"Revisar publicação"}]}));
});
function publicationTarget(d){
 const target=new URL(BASE.href);target.hash="central";
 if(d?.teste===true)target.searchParams.set("teste","1");
 else if(typeof d?.id==="string"&&/^[-\w]{1,80}$/.test(d.id))target.searchParams.set("pauta",d.id);
 return target;
}
self.addEventListener("notificationclick",event=>{
 event.notification.close();const target=publicationTarget(event.notification.data||{});
 event.waitUntil((async()=>{
  const clients=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  const inScope=clients.filter(c=>{try{const u=new URL(c.url);return u.origin===BASE.origin&&u.pathname.startsWith(BASE.pathname);}catch{return false;}});
  // Prioritize an already open app window, including the older app's review URL.
  const existing=inScope.find(c=>c.url===target.href)||inScope.find(c=>{const p=new URL(c.url).pathname;return p===BASE.pathname||p===new URL("index.html",BASE).pathname;})||inScope[0];
  if(existing){try{if(existing.url===target.href)return await existing.focus();const navigated=await existing.navigate(target.href);if(navigated)return await navigated.focus();}catch{}}
  return self.clients.openWindow(target.href);
 })());
});
