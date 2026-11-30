// Cria o par de chaves do retrato (rodar uma vez). A chave privada fica guardada cifrada pela senha.
// Uso: HUB_SENHA='...' node criar_chave.mjs ../chave.json
import {writeFileSync} from "node:fs";import {webcrypto as wc} from "node:crypto";
const senha=process.env.HUB_SENHA;if(!senha||senha.length<10)process.exit(1);
const kp=await wc.subtle.generateKey({name:"RSA-OAEP",modulusLength:3072,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["encrypt","decrypt"]);
const pub=new Uint8Array(await wc.subtle.exportKey("spki",kp.publicKey)),priv=new Uint8Array(await wc.subtle.exportKey("pkcs8",kp.privateKey));
const enc=new TextEncoder(),salt=wc.getRandomValues(new Uint8Array(16)),iv=wc.getRandomValues(new Uint8Array(12)),it=310000;
const base=await wc.subtle.importKey("raw",enc.encode(senha),"PBKDF2",false,["deriveKey"]);
const k=await wc.subtle.deriveKey({name:"PBKDF2",salt,iterations:it,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["encrypt"]);
const ct=new Uint8Array(await wc.subtle.encrypt({name:"AES-GCM",iv},k,priv));
const b=u=>Buffer.from(u).toString("base64");
writeFileSync(process.argv[2],JSON.stringify({v:2,pub:b(pub),priv:{it,salt:b(salt),iv:b(iv),ct:b(ct)}}));console.log("ok")
