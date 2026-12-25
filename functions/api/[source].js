// Cloudflare Pages Functions: provider-specific requests; secrets remain server-side.
const VALID=new Set(["crossref","openalex"]);
const normalize=s=>String(s||"").toLocaleLowerCase("tr").replace(/ı/g,"i").normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^a-z0-9 ]/g," ").trim().replace(/\s+/g," ");
function matchName(q,name){const a=normalize(q).split(" "),b=normalize(name).split(" ");return a.length>=2&&b.length>=2&&a[0]===b[0]&&a.at(-1)===b.at(-1)&&(a.length===2||a.slice(1,-1).join(" ")===b.slice(1,-1).join(" "));}
async function remote(url){
 const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),5500);
 try{const response=await fetch(url,{signal:controller.signal,headers:{Accept:"application/json","User-Agent":"ScienteraDiscover/3.0"}});
 if(!response.ok)throw new Error("provider");
 return await response.json();
 }finally{clearTimeout(timeout);}
}
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":status===200?"public, max-age=120":"no-store","X-Content-Type-Options":"nosniff"}});
export async function onRequestGet({request,params,env}){
 const source=params.source,url=new URL(request.url),q=(url.searchParams.get("q")||"").trim(),mode=url.searchParams.get("mode")||"topic",kind=url.searchParams.get("kind")||"article";
 const types={article:"type:journal-article",book:"type:book,type:book-chapter,type:monograph,type:edited-book,type:reference-book",proceedings:"type:proceedings-article,type:proceedings"};
 if(!Object.hasOwn(types,kind)||(source==="openalex"&&kind!=="article")||!VALID.has(source)||!q||q.length>160||!["topic","author"].includes(mode))return json({error:"Invalid search"},400);
 let page=Math.max(1,Math.min(20,Number(url.searchParams.get("page"))||1)); page=Math.floor(page);
 try{
  if(source==="crossref"){
   const upstream=new URL("https://api.crossref.org/works");
   upstream.searchParams.set(mode==="author"?"query.author":"query.bibliographic",q);
   upstream.searchParams.set("filter",types[kind]);
   upstream.searchParams.set("rows","20");upstream.searchParams.set("offset",String((page-1)*20));
   upstream.searchParams.set("select","DOI,title,author,container-title,published,URL,is-referenced-by-count,abstract");
   const data=await remote(upstream);
   return json({source,items:data.message?.items||[],hasMore:(data.message?.items||[]).length===20});
  }
  const u=new URL("https://api.openalex.org/works");
  const apiKey=env.OPENALEX_API_KEY;
  if(apiKey)u.searchParams.set("api_key",apiKey);
  u.searchParams.set("per-page","20");u.searchParams.set("page",String(page));
  u.searchParams.set("select","id,doi,display_name,authorships,publication_year,primary_location,cited_by_count,abstract_inverted_index");
  if(mode==="author"){
   const au=new URL("https://api.openalex.org/authors");
   au.searchParams.set("search",q);au.searchParams.set("per-page","10");au.searchParams.set("select","id,display_name");
   if(apiKey)au.searchParams.set("api_key",apiKey);
   const found=await remote(au);
   const ids=(found.results||[]).filter(a=>matchName(q,a.display_name)).map(a=>String(a.id).split("/").at(-1)).filter(id=>/^A\d+$/.test(id)).slice(0,5);
   if(!ids.length)return json({source,items:[],hasMore:false});
   u.searchParams.set("filter","type:article,author.id:"+ids.join("|"));
  }else{
   u.searchParams.set("search",q);u.searchParams.set("filter","type:article");
  }
  const data=await remote(u);
  return json({source,items:data.results||[],hasMore:(data.results||[]).length===20});
 }catch(_){return json({source,error:"Academic provider unavailable. Retry shortly."},502);}
}
