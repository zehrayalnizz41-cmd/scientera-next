import test from "node:test";
import assert from "node:assert/strict";
import {paperRecord,stableId,normalizeFollow,validOrcid} from "../public/account-logic.js";
test("saved publication fields and untrusted URL rejected",async()=>{
 const p=paperRecord({title:"  A paper  ",doi:"10.1234/test",authors:["Ada","Bora"]});
 assert.equal(p.title,"A paper");assert.equal(p.url,"https://doi.org/10.1234/test");
 assert.equal(p.authors,"Ada, Bora");
 assert.throws(()=>paperRecord({title:"Test",url:"javascript:alert(1)"}));
 assert.equal(await stableId(p.doi),await stableId(p.doi));
 assert.notEqual(await stableId(p.doi),await stableId("10.1234/other"));
});
test("follow normalization and ORCID check digit",()=>{
 assert.equal(normalizeFollow("author"," Zehra Yalnız "),"author:zehra yalnız");
 assert(validOrcid("0000-0003-2633-2022"));assert(!validOrcid("0000-0003-2633-2023"));assert(validOrcid(""));
});
