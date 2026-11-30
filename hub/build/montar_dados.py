# Junta as respostas do get_values num só arquivo para o build.mjs.
# Uso: python3 montar_dados.py <pasta_com_jsons> <saida.json> "<AAAA-MM-DD HH:MM>"
# Cada arquivo da pasta: {"id":"<planilhaId>","range":"<intervalo pedido>","resp":<resposta do get_values>}
import json,sys,glob,os
pasta,saida,quando=sys.argv[1],sys.argv[2],sys.argv[3]
R={}
for f in sorted(glob.glob(os.path.join(pasta,"*.json"))):
    d=json.load(open(f));r=d["resp"]
    v=r.get("values",[]) if isinstance(r,dict) else r
    R[d["id"]+"|"+d["range"]]=v
json.dump({"atualizado":quando,"ranges":R},open(saida,"w"),ensure_ascii=False)
print(len(R),"intervalos")
