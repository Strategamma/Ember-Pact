import {build} from 'vite';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';

const study=process.argv.includes('--board-study');
function embed(path){
  const mime=path.endsWith('.png')?'image/png':'image/svg+xml';
  return 'data:'+mime+';base64,'+readFileSync('public/'+path).toString('base64');
}
const help=Object.fromEntries(readdirSync('public/help').filter(f=>f.endsWith('.svg')).map(f=>[f.slice(0,-4),embed('help/'+f)]));
const bundle=await build({
  configFile:false,
  define:{__BOARD_STUDY__:'true',__REVIEW__:JSON.stringify(study)},
  plugins:[{
    name:'local-illustrations',
    transform(code,id){
      if(id.endsWith('/src/help.js'))return code.replace("${import.meta.env?.BASE_URL??'/'}help/${name}.svg",()=> '${'+JSON.stringify(help)+'[name]}');
      if(id.endsWith('/src/hud-pieces.js'))return code
        .replace("${import.meta.env?.BASE_URL??'/'}assets/hud/red-clan-score-v1.png",embed('assets/hud/red-clan-score-v1.png'))
        .replace("${import.meta.env?.BASE_URL??'/'}assets/hud/clan-${p?'blue':'red'}.svg",()=> '${p?"'+embed('assets/hud/clan-blue.svg')+'":"'+embed('assets/hud/clan-red.svg')+'"}');
    }
  }],
  build:{write:false,assetsInlineLimit:3000000,cssCodeSplit:false,rollupOptions:{input:'src/main.js',output:{inlineDynamicImports:true}}}
});
const js=bundle.output.find(f=>f.isEntry).code;
const css=bundle.output.find(f=>f.fileName.endsWith('.css')).source.replace(/url\(\/?(assets\/hud\/[\w-]+\.svg)\)/g,(_,path)=>'url('+embed(path)+')');
if(/\/(assets\/hud|help)\//.test(js+css)||!['sun-crystal','pact-chest','twin-wings','cast-model'].every(name=>js.includes(name)))throw Error('Check asset embedding');
if(!js.includes(study?'ember-a05-review-v1':'ember-duel-v1')||js.includes(study?'ember-duel-v1':'ember-a05-review-v1'))throw Error('Unexpected save key');
if((css.match(/data:image\/png/g)??[]).length<5)throw Error('Missing review artwork');
const html=readFileSync('index.html','utf8')
  .replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>/g,'')
  .replace('</head>',()=>'<style>'+css+'</style></head>')
  .replace('<script type="module" src="/src/main.js"></script>',()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
mkdirSync('output',{recursive:true});
writeFileSync(study?'output/Ember-Pact-Island.html':'output/Ember-Pact.html',html);
