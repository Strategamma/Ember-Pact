// Build a scope-relative asset list so the game can live under an arcade path.
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const files=readdirSync('dist',{recursive:true}).filter(path=>
  /^(index\.html|manifest\.webmanifest|ember-\d+\.png|(?:help|assets)\/.+\.(js|css|glb|png|svg))$/.test(path)
  &&!path.startsWith('assets/hudKit-'));
const hash=createHash('sha256');
for(const path of files.sort())hash.update(path).update(readFileSync('dist/'+path));
const source=readFileSync('scripts/offline-worker.js','utf8');
writeFileSync('dist/sw.js','const version="'+hash.update(source).digest('hex').slice(0,16)+'",files='+JSON.stringify(files)+';\n'+source);
