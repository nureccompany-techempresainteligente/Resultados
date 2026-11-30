// Gera o retrato diário do Mapa Empresarial (só leitura, criptografado).
// Uso: node build.mjs <mapa.html> <dados.json> <saida.enc.json>   (não precisa de senha: usa a chave pública em ../chave.json)
// dados.json: {"atualizado":"AAAA-MM-DD HH:MM","ranges":{"<planilhaId>|<intervalo>":[[...]]}}
// Nenhum dado sai deste script sem criptografia: AES-GCM 256 com chave aleatória, embrulhada em RSA-OAEP 3072.
// Só quem tem a senha da diretoria abre a chave privada (guardada cifrada em ../chave.json) no celular.
import {readFileSync,writeFileSync} from "node:fs";
import {webcrypto as wc} from "node:crypto";
const [,,mapaPath,dadosPath,outPath]=process.argv;
const chave=JSON.parse(readFileSync(new URL("../chave.json",import.meta.url),"utf8"));
let html=readFileSync(mapaPath,"utf8");
const dados=JSON.parse(readFileSync(dadosPath,"utf8"));
const n=Object.keys(dados.ranges||{}).length;
if(n<10){console.error("dados incompletos: "+n+" intervalos");process.exit(1)}
const stub=`<script>
/* Retrato do Mapa: responde às leituras com os dados do dia; escritas ficam bloqueadas. */
(function(){var D=${JSON.stringify(dados).replace(/</g,"\\u003c")};
window.__RETRATO=D.atualizado||"";
function res(v,r){var p={range:r,values:v};return {payload:p,content:[{type:"text",text:JSON.stringify(p)}]}}
var mcp={callTool:function(s,t,i){i=i||{};if(t==="get_values"){var k=i.spreadsheetId+"|"+i.range;return Promise.resolve(res(D.ranges[k]||[],i.range))}
  var e=new Error("Retrato só de leitura. Para editar, abra o Mapa no Claude.");e.code="read_only";return Promise.reject(e)},
  watchTool:function(){return function(){}},listTools:function(){return Promise.resolve([])}};
window.claude={use:function(k){return Promise.resolve(k==="mcp"?mcp:null)}};
document.addEventListener("DOMContentLoaded",function(){var b=document.createElement("div");b.className="retrato-tag";b.textContent="Retrato de "+(D.atualizado||"")+" · só leitura";document.body.appendChild(b)});
})();
</script><style>.retrato-tag{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 6px);transform:translateX(-50%);z-index:2147483000;font:600 10.5px/1 system-ui,-apple-system,sans-serif;letter-spacing:.06em;color:#cfeefc;background:rgba(1,56,76,.82);backdrop-filter:blur(8px);padding:6px 12px;border-radius:999px;pointer-events:none;white-space:nowrap}</style>`;
const i=html.indexOf("<body>");
if(i<0){console.error("sem <body>");process.exit(1)}
html=html.slice(0,i+6)+stub+html.slice(i+6);
const enc=new TextEncoder(),b64=u=>Buffer.from(u).toString("base64");
const aes=await wc.subtle.generateKey({name:"AES-GCM",length:256},true,["encrypt"]);
const iv=wc.getRandomValues(new Uint8Array(12));
const ct=new Uint8Array(await wc.subtle.encrypt({name:"AES-GCM",iv},aes,enc.encode(html)));
const pub=await wc.subtle.importKey("spki",Buffer.from(chave.pub,"base64"),{name:"RSA-OAEP",hash:"SHA-256"},false,["encrypt"]);
const wk=new Uint8Array(await wc.subtle.encrypt({name:"RSA-OAEP"},pub,new Uint8Array(await wc.subtle.exportKey("raw",aes))));
writeFileSync(outPath,JSON.stringify({v:2,wk:b64(wk),iv:b64(iv),ct:b64(ct),atualizado:dados.atualizado||""}));
console.log("ok",outPath,n+" intervalos",Math.round(ct.length/1024)+" KB");
