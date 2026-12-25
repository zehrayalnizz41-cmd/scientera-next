import {normalize,convert,acceptPaper,mergePapers,safeUrl} from "./logic.js";
const $=id=>document.getElementById(id),sources=["crossref","openalex"],names={crossref:"Crossref",openalex:"OpenAlex"};
const cache=new Map();let sequence=0,controller=null,state=null;
function el(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
function render(){
 const box=$("results");box.replaceChildren();
 if(!state.items.length){const card=el("div","","paper");card.append(el("p",state.pending?"Akademik kaynaklar taranıyor…":state.errors?"Bazı kaynaklar yanıt vermedi. Aramayı yeniden deneyin.":"Eşleşen yayın bulunamadı."));box.append(card);}
 for(const p of state.items){
  const article=el("article","","paper"),badge=el("span",names[p.source],"badge");
  article.append(badge,el("h3",p.title),el("div",p.authors.join(", ")||"Yazar bilgisi bulunmuyor.","meta"),el("div",[p.journal,p.year,p.citations+" atıf"].filter(Boolean).join(" · "),"meta"));
  if(p.abstract){const details=el("details"),sum=el("summary","Özeti göster");details.append(sum,el("p",p.abstract));article.append(details);}
  const url=safeUrl(p);if(url){const a=el("a","Yayıncıda aç ↗");a.href=url;a.target="_blank";a.rel="noopener noreferrer";const actions=el("div","","actions");actions.append(a);article.append(actions);}
  const save=el("button","Yayını kaydet");save.type="button";save.addEventListener("click",async()=>{try{const {offerSave}=await import("./account.js");await offerSave(p,save);}catch{save.textContent="Kayıt geçici olarak kullanılamıyor";}});article.append(el("div","","save-actions"));article.lastChild.append(save);
  box.append(article);
 }
 $("summary").textContent=(state.mode==="author"?"Yazar eşleşmesi":state.mode==="topic"?"Konu araması":"Otomatik arama")+" · "+state.items.length+" yayın"+(state.pending?" · Kaynaklar taranıyor":state.errors?" · Bazı kaynaklar yanıt vermedi":"");
 $("timing").textContent=state.first?("İlk sonuç: "+(state.first/1000).toFixed(2)+" sn"):"";
 $("more").hidden=state.pending>0||!Object.values(state.more).some(Boolean)||state.mode==="auto";
 $("more").disabled=state.pending>0;
}
async function fetchSource(source,q,mode,page,signal,kind){
 const key=JSON.stringify([source,q.toLocaleLowerCase("tr"),mode,page,kind]),hit=cache.get(key);
 if(hit&&Date.now()-hit.time<120000)return hit.data;
 const u=new URL("/api/"+source,location.origin);u.searchParams.set("q",q);u.searchParams.set("mode",mode);u.searchParams.set("page",page);u.searchParams.set("kind",kind);
 const response=await fetch(u,{signal});if(!response.ok)throw Error("provider");
 const raw=await response.json(),data={items:(raw.items||[]).map(r=>convert(source,r)).filter(p=>acceptPaper(p,q,mode)),more:!!raw.hasMore};
 if(cache.size>100)cache.delete(cache.keys().next().value);cache.set(key,{time:Date.now(),data});return data;
}
function add(items){if(items.length&&!state.first)state.first=Math.max(1,performance.now()-state.started);state.items=mergePapers(state.items,items);}
function status(source,text){$(source+"Status").textContent=text;}
async function runSearch(q,mode,append=false,kind="article"){
 const id=++sequence;if(controller)controller.abort();controller=new AbortController();const signal=controller.signal;
 const ambiguous=mode==="auto"&&normalize(q).split(" ").length>=2&&normalize(q).split(" ").length<=4&&!/\d/.test(q);
 if(!append)state={q,kind,mode:ambiguous?"auto":mode==="auto"?"topic":mode,items:[],page:1,first:0,started:performance.now(),more:{},pending:0,errors:0};
 else{state.page++;state.errors=0;}
 const activeSources=state.kind==="article"?sources:["crossref"];
 const requestModes=ambiguous?["author","topic"]:[state.mode];
 const buffered=[],counts={author:0,topic:0},remaining={author:0,topic:0};for(const m of requestModes)remaining[m]=activeSources.length;
 const tasks=[];state.pending=activeSources.length*requestModes.length;
 for(const source of sources)status(source,activeSources.includes(source)?"Taranıyor…":"Bu yayın türünde kullanılmıyor");
 render();
 for(const source of activeSources)for(const m of requestModes){
  tasks.push((async()=>{
   try{
    const data=await fetchSource(source,q,m,state.page,signal,state.kind);if(id!==sequence)return;
    counts[m]++;
    if(ambiguous&&state.mode==="auto"){
     if(m==="author"&&data.items.length){state.mode="author";add(data.items);state.more[source]=data.more;}
     else if(m==="topic")buffered.push({source,...data});
    }else if(state.mode===m){add(data.items);state.more[source]=data.more;}
    status(source,"Yanıt alındı");
   }catch(e){if(id!==sequence||e.name==="AbortError")return;state.errors++;status(source,"Yanıt yok");}
   finally{
    if(id!==sequence)return;
    remaining[m]--;state.pending--;
    if(ambiguous&&state.mode==="auto"&&remaining.author===0){
     state.mode="topic";
     for(const data of buffered){add(data.items);state.more[data.source]=data.more;}
    }
    render();
   }
  })());
 }
 await Promise.allSettled(tasks);
}
$("searchForm").addEventListener("submit",e=>{e.preventDefault();const q=$("query").value.trim();if(q)runSearch(q,$("mode").value,false,$("kind").value);});
$("more").addEventListener("click",()=>{if(state&&!state.pending)runSearch(state.q,state.mode,true,state.kind);});
