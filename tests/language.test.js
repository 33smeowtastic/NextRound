import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { blankState } from '../core.js';
import { dimensionLabel, sampleView, storedDimensionName, uiText } from '../language.js';

const route=readFileSync(new URL('../language-route.js',import.meta.url),'utf8');
function open(path,languages,{saved,blocked,cancel,guide,missing}={}){
  const location=new URL(path,'https://nextround.apps.brothforge.com/');
  let destination;
  location.replace=href=>{destination=new URL(href)};
  const documentElement={dataset:{},lang:/^\/en\//.test(path)&&!missing?'en':'zh-CN'};
  const localStorage={getItem(){if(blocked)throw new Error('unavailable');return saved},
    setItem(key,value){assert.equal(key,'nextround:language');if(blocked)throw new Error('unavailable');saved=value}};
  const currentScript={src:new URL('/language-route.js',location).href,hasAttribute:key=>key==='data-guide'?guide:missing};
  const context={location,URL,Event,window:{dispatchEvent:()=>!cancel},navigator:{languages,language:languages[0]},document:{documentElement,currentScript},localStorage};
  runInNewContext(route,context);
  return {get next(){return destination?.href},get saved(){return saved},root:documentElement,choose:()=>context.window.nextRoundLanguage.switchLanguage()};
}
test('ordinary app and guide entries choose the first supported browser language, without storing a preference',()=>{
  for(const languages of [['en-US'],['fr','en-GB','zh-TW'],['EN']]){
    const session=open('/?space=demo#/train',languages);
    assert.equal(session.next,'https://nextround.apps.brothforge.com/en/app/?space=demo#/train');
    assert.equal(session.saved,undefined);
    assert.equal(open('/about/',languages,{guide:true}).next,'https://nextround.apps.brothforge.com/en/');
  }
  for(const languages of [['zh-HK','en'],['zh-CN'],['zh-Hant'],['de'],[]]) assert.equal(open('/',languages).next,undefined);
});
test('explicit language, saved preference, manual switch and unavailable storage have distinct effects',()=>{
  const linked=open('/en/app/#/knowledge',['zh'],{saved:'zh-CN'});
  assert.equal(linked.next,undefined);
  assert.equal(linked.saved,'zh-CN');
  const explicit=open('/?lang=en#/', ['zh'],{saved:'zh-CN'});
  assert.equal(explicit.next,'https://nextround.apps.brothforge.com/en/app/?lang=en#/');
  assert.equal(explicit.saved,'zh-CN');
  const manual=open('/en/app/?space=demo#/knowledge',['en']);manual.choose();
  assert.equal(manual.next,'https://nextround.apps.brothforge.com/?space=demo#/knowledge');
  assert.equal(manual.saved,'zh-CN');
  const denied=open('/en/app/',['en'],{blocked:true});denied.choose();
  assert.equal(denied.next,'https://nextround.apps.brothforge.com/?lang=zh-CN');
  const guarded=open('/en/app/',['en'],{cancel:true});guarded.choose();
  assert.equal(guarded.next,undefined);assert.equal(guarded.saved,undefined);
  const lost=open('/unknown',['en-GB'],{missing:true});
  assert.equal(lost.root.lang,'en');assert.equal(lost.next,undefined);
});
test('only known example fields and fixed dimension labels receive a presentation translation',()=>{
  const seed=blankState();seed.settings.demo=true;
  seed.questions=[{id:'demo-q-1',revision:1,text:'请介绍一个您推动落地的代表项目。',category:'项目经历'}];
  const live=structuredClone(seed);
  live.questions.push({id:'mine',revision:1,text:'请介绍一个您推动落地的代表项目。'});
  const raw=JSON.stringify(live);
  const original=globalThis.document;
  try{
    globalThis.document={documentElement:{lang:'en'}};
    const display=sampleView(live,seed);
    assert.match(display.questions[0].text,/Tell me/);
    assert.equal(display.questions[0].category,'项目经历');
    assert.equal(display.questions[1].text,live.questions[1].text);
    assert.equal(JSON.stringify(live),raw);
    live.questions[0].revision++;
    assert.equal(sampleView(live,seed).questions[0].text,live.questions[0].text);
    live.questions[0].revision=1;
    live.questions[0].text='观山设计';
    assert.equal(sampleView(live,seed).questions[0].text,'观山设计');
    delete live.settings.demo;
    assert.equal(sampleView(live,seed),live);
    const list=live.settings.dimensions;
    assert.equal(dimensionLabel(list[0]),'Compensation');
    assert.equal(dimensionLabel({id:'custom',name:'薪酬回报'}),'薪酬回报');
    assert.equal(storedDimensionName(list,'salary','Compensation'),'薪酬回报');
    assert.equal(storedDimensionName(list,'salary','自定'),'自定');
    assert.equal(uiText('{0} / {1}','$&','{0}'), '$& / {0}');
  }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original}
});
