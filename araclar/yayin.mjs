// node araclar/yayin.mjs <çalışma klasörü>  : out/ içindeki yazıları data/ altına ekler, sözlükleri günceller
import fs from "fs";import path from "path";const w=process.argv[2],root=path.resolve(import.meta.dirname,".."),o=path.join(w,"out");
const ix=path.join(root,"data/index.json");let L=fs.existsSync(ix)?JSON.parse(fs.readFileSync(ix,"utf8")):[];let n=0;
for(const f of fs.readdirSync(o)){const m=f.match(/^texts__(.+)\.json$/);if(!m)continue;const id=m[1];if(L.some(t=>t.id===id)){console.log("zaten var, atlandı: "+id);continue}fs.copyFileSync(path.join(o,`bodies__${id}.json`),path.join(root,`data/bodies/${id}.json`));L.push({id,...JSON.parse(fs.readFileSync(path.join(o,f),"utf8"))});n++}
L.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));fs.writeFileSync(ix,"["+L.map(x=>JSON.stringify(x)).join(",\n")+"]\n");
for(const l of["en","es"])if(fs.existsSync(path.join(o,`dict-${l}.json`)))fs.copyFileSync(path.join(o,`dict-${l}.json`),path.join(root,`araclar/dict-${l}.json`));console.log(n+" yazı eklendi, toplam "+L.length);
