// Gera os retratos só leitura de TODOS os sistemas (Mapa e setores), criptografados como o do Mapa.
// Uso: node build_todos.mjs <pasta_html> <abas.json> <pasta_saida>
//   <pasta_html>: mapa.html fin.html av.html proc.html bdr.html esc.html traf.html (baixados do Claude)
//   <abas.json>: {"atualizado":"dd/mm HH:MM","abas":{"<planilhaId>|<Aba>":[[linha1...],[linha2...]]}}  (aba inteira, desde a linha 1)
// Cada sistema vira <pasta_saida>/<chave>.enc.json. Leituras da planilha são respondidas com recortes das abas;
// escritas ficam bloqueadas; links entre sistemas apontam para o próprio retrato (?s=chave).
import {readFileSync,writeFileSync,existsSync} from "node:fs";
import {webcrypto as wc} from "node:crypto";
const [,,pasta,abasPath,outDir]=process.argv;
const chave=JSON.parse(readFileSync(new URL("../chave.json",import.meta.url),"utf8"));
const dados=JSON.parse(readFileSync(abasPath,"utf8"));
const nAbas=Object.keys(dados.abas||{}).length;
if(nAbas<20){console.error("dados incompletos: "+nAbas+" abas");process.exit(1)}
const SIS={
 mapa:{nome:"Mapa",ids:["Jo8KL8XbvAmTBfmwmBhbQq","901c144d-4ac3-4b87-9eaf-2b5e8a32960e"]},
 fin:{nome:"Financeiro",ids:["ScWVdEgKGHnXjikAkSSQ2z","cf69acaa-f45a-41ec-9922-53a8ff59edc7"]},
 av:{nome:"Audiovisual",ids:["Nvrj6tRDWFrbu7wJ4DLfNF","b194f9f1-37ac-41a0-ab0a-39585c4dc600"]},
 proc:{nome:"Processos",ids:["Xy8G4yykpTBE7i1gBAowFy","fac848f1-6139-4c75-92be-94b5796206bc"]},
 bdr:{nome:"BDR",ids:["LsEg4WjJMaF4pf7kp51oca","a0e13fe6-4989-4be8-a40d-677530ad94e7"]},
 esc:{nome:"Escritório",ids:["1p95t6Uwp5K4SDUtMWaQRW","0694f071-2e21-4e19-a0dd-5c3b2aceaa81"]},
 traf:{nome:"Tráfego",ids:["N8UWUoEZUrTq7pKXgUyibT","ab1b1221-35f3-4364-80d1-6b9a526e6ae2"]}
};
const MAPA={};for(const [k,s] of Object.entries(SIS))for(const id of s.ids)MAPA[id]=k;
const enc=new TextEncoder(),b64=u=>Buffer.from(u).toString("base64");
const pub=await wc.subtle.importKey("spki",Buffer.from(chave.pub,"base64"),{name:"RSA-OAEP",hash:"SHA-256"},false,["encrypt"]);
let feitos=0;
for(const [k,s] of Object.entries(SIS)){
  const p=pasta+"/"+k+".html";
  if(!existsSync(p)){console.error("faltou "+p);process.exit(1)}
  let html=readFileSync(p,"utf8");
  // links do Claude para outros sistemas viram links do retrato
  html=html.replace(/https:\/\/claude\.ai\/(?:code\/)?artifact\/([A-Za-z0-9-]+)(#[^"'`\s<)]*)?/g,(m,id)=>MAPA[id]?"?s="+MAPA[id]:m);
  const stub=`<script>
/* Retrato ${s.nome}: leituras respondidas com as abas do dia; escritas bloqueadas. */
(function(){var D=${JSON.stringify(dados).replace(/</g,"\\u003c")},MAP=${JSON.stringify(MAPA)};
window.__RETRATO=D.atualizado||"";
function col(c){var n=0;for(var i=0;i<c.length;i++)n=n*26+(c.charCodeAt(i)-64);return n-1}
function recorte(id,r){var m=/^'?(.+?)'?(?:!([A-Z]*)(\\d*)(?::([A-Z]*)(\\d*))?)?$/.exec(r||"");if(!m)return [];
  var t=D.abas[id+"|"+m[1]];if(!t)return [];
  var r0=m[3]?+m[3]-1:0,r1=m[5]?+m[5]:(m[4]===undefined&&m[3]?+m[3]:t.length),c0=m[2]?col(m[2]):0,c1=m[4]?col(m[4])+1:(m[2]&&m[4]===undefined&&m[3]?c0+1:1e9);
  var out=t.slice(r0,r1).map(function(l){l=(l||[]).slice(c0,c1);while(l.length&&(l[l.length-1]===""||l[l.length-1]==null))l.pop();return l});
  while(out.length&&!out[out.length-1].length)out.pop();return out}
function res(v,r){var p={range:r,values:v};return {payload:p,structuredContent:p,content:[{type:"text",text:JSON.stringify(p)}]}}
var mcp={callTool:function(sv,t,i){i=i||{};if(t==="get_values")return Promise.resolve(res(recorte(i.spreadsheetId,i.range),i.range));
  var e=new Error("Retrato só de leitura. Para editar, abra o sistema no Claude.");e.code="read_only";return Promise.reject(e)},
  watchTool:function(){return function(){}},listTools:function(){return Promise.resolve([])}};
window.claude={use:function(k){return Promise.resolve(k==="mcp"?mcp:null)}};
function alvo(u){var m=/claude\\.ai\\/(?:code\\/)?artifact\\/([A-Za-z0-9-]+)/.exec(u||"");return m&&MAP[m[1]]?"?s="+MAP[m[1]]:null}
var wo=window.open;window.open=function(u){var a=alvo(String(u||""))||(/^\\?s=/.test(String(u||""))?String(u):null);if(a){location.href=a;return null}return wo.apply(window,arguments)};
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href")||"",d=alvo(h)||(/^\\?s=/.test(h)?h:null);if(d){e.preventDefault();location.href=d}},true);
document.addEventListener("DOMContentLoaded",function(){var b=document.createElement("div");b.className="retrato-tag";b.textContent="${s.nome} · retrato de "+(D.atualizado||"")+" · só leitura";document.body.appendChild(b)});
})();
</script><style>.retrato-tag{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 6px);transform:translateX(-50%);z-index:2147483000;font:600 10.5px/1 system-ui,-apple-system,sans-serif;letter-spacing:.06em;color:#cfeefc;background:rgba(1,56,76,.82);backdrop-filter:blur(8px);padding:6px 12px;border-radius:999px;pointer-events:none;white-space:nowrap}</style>`;
  const i=html.indexOf("<body>");
  if(i<0){console.error("sem <body> em "+k);process.exit(1)}
  html=html.slice(0,i+6)+stub+html.slice(i+6);
  const aes=await wc.subtle.generateKey({name:"AES-GCM",length:256},true,["encrypt"]);
  const iv=wc.getRandomValues(new Uint8Array(12));
  const ct=new Uint8Array(await wc.subtle.encrypt({name:"AES-GCM",iv},aes,enc.encode(html)));
  const wk=new Uint8Array(await wc.subtle.encrypt({name:"RSA-OAEP"},pub,new Uint8Array(await wc.subtle.exportKey("raw",aes))));
  writeFileSync(outDir+"/"+k+".enc.json",JSON.stringify({v:2,wk:b64(wk),iv:b64(iv),ct:b64(ct),atualizado:dados.atualizado||""}));
  feitos++;console.log(k,Math.round(ct.length/1024)+" KB");
}
console.log("ok "+feitos+" sistemas, "+nAbas+" abas");
