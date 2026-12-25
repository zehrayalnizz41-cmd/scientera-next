import {firebaseConfig,allowSignup} from "./firebase-config.js";
import {paperRecord,stableId,normalizeFollow,validOrcid} from "./account-logic.js";
const $=id=>document.getElementById(id);
const configured=Boolean(firebaseConfig.apiKey&&firebaseConfig.authDomain&&firebaseConfig.projectId&&firebaseConfig.appId);
let sdkPromise;
async function sdk(){
 if(!configured)throw Error("Hesap hizmeti henüz etkin değil.");
 if(!sdkPromise)sdkPromise=(async()=>{
  const base="https://www.gstatic.com/firebasejs/13.5.1/";
  const [app,a,f]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js"),import(base+"firebase-firestore.js")]);
  const instance=app.initializeApp(firebaseConfig);return {a,f,auth:a.getAuth(instance),db:f.getFirestore(instance)};
 })().catch(e=>{sdkPromise=null;throw e});
 return sdkPromise;
}
export async function offerSave(p,button){
 try{
  const record=paperRecord(p);
  sessionStorage.setItem("scientera-pending-save",JSON.stringify(record));
  location.assign("./account.html");
 }catch(e){button.textContent="Yayın kaydedilemedi";button.title=e.message;}
}
const show=(id,yes)=>{$(id).hidden=!yes};
const text=(id,value)=>{$(id).textContent=value};
function message(e){if(e?.code?.startsWith("auth/"))return {"auth/invalid-credential":"E-posta veya şifre geçersiz.","auth/email-already-in-use":"Bu e-posta zaten kayıtlı.","auth/too-many-requests":"Çok fazla deneme. Daha sonra tekrar deneyin.","auth/network-request-failed":"Bağlantı kurulamadı.","auth/unauthorized-domain":"Bu adres henüz Firebase girişine tanımlanmamış."}[e.code]||"Hesap işlemi tamamlanamadı.";return e?.code?"Veri işlemi tamamlanamadı ("+e.code+").":e?.message||"İşlem tamamlanamadı.";}
function bind(id,event,action){$(id).addEventListener(event,async e=>{e.preventDefault();const button=e.submitter||e.currentTarget;button.disabled=true;try{await action(e);}catch(err){text("accountStatus",message(err));}finally{button.disabled=false;}});}
function row(parent,title,detail,remove,href){const box=document.createElement("div"),name=document.createElement("strong");name.textContent=title;box.append(name);if(detail){const p=document.createElement("p");p.className="meta";p.textContent=detail;box.append(p);}if(href){try{const u=new URL(href);if(["http:","https:"].includes(u.protocol)){const a=document.createElement("a");a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Yayını aç ↗";box.append(a,document.createElement("br"));}}catch{}}if(remove){const b=document.createElement("button");b.textContent="Kaldır";b.onclick=async()=>{b.disabled=true;try{await remove();}catch(e){text("accountStatus",message(e));}finally{b.disabled=false;}};box.append(b);}parent.append(box);}
async function accountMain(){
 if(!configured){show("unconfigured",true);text("accountStatus","Üyelik henüz yayına alınmadı.");return;}
 const {a,f,auth,db}=await sdk();let signup=false,uid=null,epoch=0;
 const owner=()=>{const u=auth.currentUser;if(!u?.emailVerified||uid!==u.uid)throw Error("Doğrulanmış hesabınızla giriş yapın.");return u.uid;};
 const col=(name)=>f.collection(db,"users",owner(),name);
 const ref=(name,id)=>f.doc(db,"users",owner(),name,id);
 const profile=()=>f.doc(db,"users",owner());
 const cursors={saved:null,myPapers:null};
 async function load(name,append=false){
  const id=owner(),token=epoch,target=$(name),moreId=name==="saved"?"moreSaved":name==="myPapers"?"moreMine":null;
  const constraints=[f.orderBy("createdAt","desc"),f.limit(30)];
  if(append&&cursors[name])constraints.splice(1,0,f.startAfter(cursors[name]));
  const snap=await f.getDocs(f.query(col(name),...constraints));
  if(token!==epoch||id!==auth.currentUser?.uid)return;
  if(!append)target.replaceChildren();
  for(const d of snap.docs){const v=d.data();row(target,v.title||v.name,v.authors||v.kind,async()=>{if(owner()!==id)throw Error("Hesap değişti.");await f.deleteDoc(f.doc(db,"users",id,name,d.id));await load(name);},v.url);}
  if(!snap.size&&!append)target.textContent="Henüz kayıt yok.";
  if(moreId){cursors[name]=snap.docs.at(-1)||null;show(moreId,snap.size===30);}
 }
 async function save(name,record){const userId=owner(),id=await stableId(record.doi||record.url);if(owner()!==userId)throw Error("Hesap değişti.");await f.setDoc(ref(name,id),{...record,createdAt:f.serverTimestamp()});text("accountStatus","Yayın kaydedildi.");await load(name);}
 async function pending(){
  const p=$("pendingSave");p.replaceChildren();show("pendingSave",false);
  const raw=sessionStorage.getItem("scientera-pending-save");if(!raw)return;
  let record;try{record=paperRecord(JSON.parse(raw));}catch{sessionStorage.removeItem("scientera-pending-save");return;}
  show("pendingSave",true);const title=document.createElement("h2");title.textContent="Kaydedilecek yayın";const label=document.createElement("p");label.textContent=record.title;const b=document.createElement("button");b.className="primary";b.textContent="Bu hesabıma kaydet";b.onclick=async()=>{b.disabled=true;try{await save("saved",record);sessionStorage.removeItem("scientera-pending-save");show("pendingSave",false);}catch(e){text("accountStatus",message(e));}finally{b.disabled=false;}};const cancel=document.createElement("button");cancel.textContent="Vazgeç";cancel.onclick=()=>{sessionStorage.removeItem("scientera-pending-save");show("pendingSave",false);};p.append(title,label,b,cancel);
 }
 async function loadAll(){
  const id=owner(),token=epoch;const s=await f.getDoc(profile());if(token!==epoch||id!==auth.currentUser?.uid)return;
  const p=s.data()||{};for(const k of ["displayName","affiliation","orcid","interests"])$(k).value=p[k]||"";
  await Promise.all([load("saved"),load("myPapers"),load("follows")]);if(token===epoch)await pending();
 }
 a.onAuthStateChanged(auth,async u=>{epoch++;uid=null;show("authPanel",!u);show("verifyPanel",!!u&&!u.emailVerified);show("memberPanel",!!u&&u.emailVerified);for(const n of ["saved","myPapers","follows"])$(n).replaceChildren();if(!u){text("accountStatus","Giriş yaparak araştırma alanınıza erişin.");return;}if(!u.emailVerified){text("accountStatus","E-posta doğrulaması gerekiyor.");return;}uid=u.uid;text("memberName",u.email||"");text("accountStatus","Hesabınız açık.");try{await loadAll();}catch(e){text("accountStatus",message(e));}});
 show("toggleSignup",allowSignup);
 bind("toggleSignup","click",()=>{signup=!signup;show("repeatLabel",signup);$("repeat").required=signup; $("password").minLength=signup?8:0; $("password").autocomplete=signup?"new-password":"current-password";text("authSubmit",signup?"Üye ol":"Giriş yap");text("toggleSignup",signup?"Girişe dön":"Yeni hesap oluştur");});
 bind("authForm","submit",async()=>{const email=$("email").value.trim(),pw=$("password").value;await a.setPersistence(auth,$("remember").checked?a.browserLocalPersistence:a.browserSessionPersistence);if(signup){if(!allowSignup)throw Error("Yeni üyelik kapalı.");if(pw!==$("repeat").value)throw Error("Şifreler eşleşmiyor.");const u=await a.createUserWithEmailAndPassword(auth,email,pw);await a.sendEmailVerification(u.user);text("accountStatus","Doğrulama e-postası gönderildi.");}else{await a.signInWithEmailAndPassword(auth,email,pw);}$("password").value="";$("repeat").value="";});
 bind("reset","click",async()=>{const email=$("email").value.trim();if(!email||!$("email").checkValidity())throw Error("Geçerli e-posta adresi girin.");try{await a.sendPasswordResetEmail(auth,email);}catch(e){if(e.code!=="auth/user-not-found")throw e;}text("accountStatus","Adres kayıtlıysa parola yenileme e-postası gönderilir.");});
 for(const id of ["logout","logoutUnverified"])bind(id,"click",()=>a.signOut(auth));
 bind("resend","click",async()=>{if(!auth.currentUser)throw Error("Önce giriş yapın.");await a.sendEmailVerification(auth.currentUser);text("accountStatus","Doğrulama e-postası gönderildi.");});
 bind("checkVerified","click",async()=>{const u=auth.currentUser;if(!u)return;await a.reload(u);await a.getIdToken(u,true);if(u.emailVerified)location.reload();else text("accountStatus","Henüz doğrulama tamamlanmamış.");});
 bind("refresh","click",loadAll);
 bind("profileForm","submit",async()=>{const data={};for(const k of ["displayName","affiliation","orcid","interests"])data[k]=$(k).value.trim();if(!data.displayName)throw Error("Ad soyad gerekli.");if(!validOrcid(data.orcid))throw Error("ORCID numarası geçerli değil.");await f.setDoc(profile(),{...data,updatedAt:f.serverTimestamp()});text("accountStatus","Profil kaydedildi.");});
 bind("followForm","submit",async()=>{const kind=$("followKind").value,name=$("followName").value.trim();if(!name)throw Error("Ad veya alan gerekli.");await f.setDoc(ref("follows",await stableId(normalizeFollow(kind,name))),{kind,name,createdAt:f.serverTimestamp()});$("followName").value="";await load("follows");});
 bind("myPaperForm","submit",async()=>{const raw=$("myUrl").value.trim();const isDoi=/^(?:https?:\/\/(?:dx\.)?doi\.org\/)?10\.\d{4,9}\/.+/i.test(raw);await save("myPapers",paperRecord({title:$("myTitle").value,doi:isDoi?raw.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,""):"",url:raw,source:"manual"}));$("myTitle").value="";$("myUrl").value="";});
 bind("moreSaved","click",()=>load("saved",true)); bind("moreMine","click",()=>load("myPapers",true));
}
if($("authPanel"))accountMain().catch(e=>{show("unconfigured",true);text("accountStatus",message(e));});
