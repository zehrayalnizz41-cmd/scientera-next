import {safeUrl} from "./logic.js";
export function paperRecord(p){
 const url=safeUrl(p);if(!url||!String(p.title||"").trim())throw Error("Yayın bağlantısı veya başlığı geçersiz.");
 return {title:String(p.title).trim().slice(0,500),url:url.slice(0,1000),doi:String(p.doi||"").trim().toLowerCase().replace(/^https?:\/\/(?:dx\.)?doi\.org\//,"").slice(0,300),authors:(Array.isArray(p.authors)?p.authors.join(", "):String(p.authors||"")).slice(0,1000),journal:String(p.journal||"").slice(0,300),year:String(p.year||"").slice(0,10),source:String(p.source||"manual").slice(0,30)};
}
export async function stableId(value){
 const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
 return Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,"0")).join("");
}
export function normalizeFollow(kind,name){return kind+":"+name.trim().toLocaleLowerCase("tr").normalize("NFC");}
export function validOrcid(value){
 if(!value)return true;
 if(!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(value))return false;
 const s=value.replaceAll("-","");let total=0;
 for(const n of s.slice(0,15))total=(total+Number(n))*2;
 const check=(12-total%11)%11;return s.at(-1)===(check===10?"X":String(check));
}
