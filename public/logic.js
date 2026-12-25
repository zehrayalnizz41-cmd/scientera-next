export const normalize=s=>String(s||"").toLocaleLowerCase("tr").replace(/ı/g,"i").normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^a-z0-9 ]/g," ").trim().replace(/\s+/g," ");
export function matchName(q,name){const a=normalize(q).split(" "),b=normalize(name).split(" ");return a.length>=2&&b.length>=2&&a[0]===b[0]&&a.at(-1)===b.at(-1)&&(a.length===2||a.slice(1,-1).join(" ")===b.slice(1,-1).join(" "));}
const clean=s=>String(s||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
const doi=s=>String(s||"").trim().toLowerCase().replace(/^https?:\/\/(?:dx\.)?doi\.org\//,"");
export function convert(source,r){
 if(source==="crossref")return {source,title:clean(r.title?.[0]),authors:(r.author||[]).map(a=>[a.given,a.family].filter(Boolean).join(" ")),doi:doi(r.DOI),url:r.URL||"",journal:r["container-title"]?.[0]||"",year:r.published?.["date-parts"]?.[0]?.[0]||"",citations:r["is-referenced-by-count"]||0,abstract:clean(r.abstract)};
 const pairs=[];for(const [word,positions] of Object.entries(r.abstract_inverted_index||{}))for(const pos of positions)pairs.push([pos,word]);
 pairs.sort((a,b)=>a[0]-b[0]);
 return {source,title:clean(r.display_name),authors:(r.authorships||[]).map(a=>a.author?.display_name||"").filter(Boolean),doi:doi(r.doi),url:r.primary_location?.landing_page_url||r.id||"",journal:r.primary_location?.source?.display_name||"",year:r.publication_year||"",citations:r.cited_by_count||0,abstract:pairs.map(x=>x[1]).join(" ")};
}
export function acceptPaper(p,q,mode){return !!p.title&&(mode!=="author"||p.authors.some(n=>matchName(q,n)));}
export function mergePapers(old,incoming){const result=[...old];for(const p of incoming){const ix=result.findIndex(x=>(x.doi&&p.doi)?x.doi===p.doi:normalize(x.title)===normalize(p.title));if(ix<0)result.push(p);else if(!result[ix].abstract&&p.abstract)result[ix]={...result[ix],abstract:p.abstract};}return result;}
export function safeUrl(p){const value=p.doi?"https://doi.org/"+p.doi:p.url;try{const u=new URL(value);return ["https:","http:"].includes(u.protocol)?u.href:"";}catch{return "";}}
