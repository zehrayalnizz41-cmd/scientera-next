import test from "node:test";
import assert from "node:assert/strict";
import {matchName,convert,acceptPaper,mergePapers,safeUrl} from "../public/logic.js";
import {onRequestGet} from "../functions/api/[source].js";
test("full-name filtering and Turkish normalization",()=>{
 assert(matchName("ayşe öztürk","Ayse Ozturk"));
 assert(matchName("talha yalnız","TALHA YALNIZ"));
 assert(!matchName("Talha Yalnız","Talha Demir"));
 assert(!acceptPaper({title:"Test",authors:["Talha Demir","Ahmet Yalnız"]},"talha yalnız","author"));
 assert(acceptPaper({title:"Test",authors:["Zehra Yalnız","Talha Yalnız"]},"talha yalnız","author"));
});
test("Crossref conversion, dedupe and safe links",()=>{
 const p=convert("crossref",{title:["An article"],DOI:"10.1/test",author:[{given:"Jane",family:"Smith"}]});
 assert.equal(p.authors[0],"Jane Smith");
 assert.equal(mergePapers([p],[{...p,source:"openalex"}]).length,1);
 assert.equal(safeUrl({url:"javascript:alert(1)"}),"");
});
test("API routes source and strict OpenAlex identity search",async()=>{
 const original=globalThis.fetch;const calls=[];
 globalThis.fetch=async u=>{calls.push(String(u));return new Response(JSON.stringify(String(u).includes("/authors")?{results:[{id:"https://openalex.org/A123",display_name:"Ayşe Öztürk"},{id:"https://openalex.org/A456",display_name:"Ayşe Çelik"}]}:{results:[],message:{items:[]}}),{status:200});};
 try{
 const res=await onRequestGet({request:new Request("https://localhost/api/openalex?q=ay%C5%9Fe%20%C3%B6zt%C3%BCrk&mode=author"),params:{source:"openalex"},env:{OPENALEX_API_KEY:"test-key"}});
 assert.equal(res.status,200);assert(calls[1].includes("A123"));assert(!calls[1].includes("A456"));assert(!(await res.text()).includes("test-key"));
 const cr=await onRequestGet({request:new Request("https://localhost/api/crossref?q=Jane%20Smith&mode=author"),params:{source:"crossref"},env:{}});
 assert.equal(cr.status,200);assert(calls[2].includes("query.author=Jane+Smith"));
 }finally{globalThis.fetch=original;}
});
test("book and proceedings queries do not silently become article search",async()=>{
 const original=globalThis.fetch;const calls=[];
 globalThis.fetch=async u=>{calls.push(new URL(u));return new Response(JSON.stringify({message:{items:[]}}));};
 try{
 for (const kind of ["book","proceedings"]){
 const r=await onRequestGet({request:new Request("https://localhost/api/crossref?q=economics&kind="+kind),params:{source:"crossref"},env:{}});
 assert.equal(r.status,200);assert(calls.at(-1).searchParams.get("filter").includes(kind==="book"?"type:book":"type:proceedings-article"));
 }
 const r=await onRequestGet({request:new Request("https://localhost/api/crossref?q=economics&kind=invalid"),params:{source:"crossref"},env:{}});assert.equal(r.status,400);
 }finally{globalThis.fetch=original;}
});
