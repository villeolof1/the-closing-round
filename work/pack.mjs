import {build} from 'esbuild';
import fs from 'node:fs';
const r=await build({entryPoints:['work/round.js'],bundle:true,minify:true,write:false,legalComments:'inline'});
const page=fs.readFileSync('work/round.html','utf8').replace('/*BUNDLE*/',()=>r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync('outputs/The Closing Round.html',page);
