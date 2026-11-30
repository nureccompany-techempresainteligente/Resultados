# Junta as abas inteiras lidas com get_values num só arquivo para o build_todos.mjs.
# Uso: python3 montar_abas.py <pasta_com_jsons> <saida.json> "<dd/mm HH:MM>"
# Cada arquivo da pasta: {"id":"<planilhaId>","aba":"<nome da aba>","resp":<resposta do get_values da aba inteira>}
import json,sys,glob,os
pasta,saida,quando=sys.argv[1],sys.argv[2],sys.argv[3]
A={}
for f in sorted(glob.glob(os.path.join(pasta,"*.json"))):
    d=json.load(open(f));r=d["resp"]
    if isinstance(r,dict):r=r.get("values",r.get("payload",{}).get("values",[]) if isinstance(r.get("payload"),dict) else [])
    A[d["id"]+"|"+d["aba"]]=r or []
json.dump({"atualizado":quando,"abas":A},open(saida,"w"),ensure_ascii=False)
print(len(A),"abas")
