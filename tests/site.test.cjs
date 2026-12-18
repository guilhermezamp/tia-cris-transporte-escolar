const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=require('node:path').resolve(__dirname,'..')+'/';
const coverage=JSON.parse(fs.readFileSync(root+'cep-coverage.json'));
function setup({cep='03514001',page='transport_2027',school='confirmed',failCoverage=false,notFound=false,failService=false}={}) {
 const nodes={};const make=()=>({hidden:true,dataset:{},value:'',textContent:'',disabled:false,attrs:{},classList:{add(){},remove(){},contains(){return false}},handlers:{},addEventListener(n,f){this.handlers[n]=f},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k];if(k==="href")delete this.href},focus(){},scrollIntoView(){}});
 for(const id of ['school-choice','school-question','school-answer','school-summary','change-school','school-route','without-cep','cep-form','cep-input','cep-status','cep-result','result-label','result-neighborhood','result-address','result-message','result-whatsapp','result-icon','cep-fallback-whatsapp','year']) nodes[id]=make();
 for (const [id,node] of Object.entries(nodes)) node.id=id;
 const button=make(),label=make();button.querySelector=()=>label;nodes['cep-form'].querySelector=()=>button;nodes['cep-input'].value=cep;
 const events=[],calls=[],docHandlers={};let failure=failCoverage;
 const document={body:{dataset:{pageType:page}},querySelector:s=>nodes[s.slice(1)],addEventListener:(n,f)=>docHandlers[n]=f};
 const window={location:{pathname:page==='home'?'/':'/matriculas-2027-transporte-escolar-unidade-penha/'},gtag:(...x)=>events.push(x)};
 const fetch=async(url)=>{calls.push(url);if(url==='/cep-coverage.json'){if(failure){failure=false;throw Error('offline')}return {ok:true,json:async()=>coverage}} if(failService)throw Error('offline');return {ok:true,json:async()=>notFound?{erro:true}:{logradouro:'Test street',bairro:'Test neighborhood',localidade:'São Paulo',uf:'SP'}}};
 const ctx=vm.createContext({window,document,fetch,AbortController,setTimeout,clearTimeout,Date,encodeURIComponent});
 const analytics=fs.readFileSync(root+'analytics.js','utf8');vm.runInContext(analytics,ctx);vm.runInContext(analytics,ctx);vm.runInContext(fs.readFileSync(root+'script.js','utf8'),ctx);
 const select=school=>nodes['school-choice'].handlers.click({target:{closest:()=>({dataset:{school}})}});
 const setCep=value=>{nodes['cep-input'].value=value; nodes['cep-input'].handlers.input({target:nodes['cep-input']});docHandlers.input({target:{id:'cep-input'}})};
 const change=()=>nodes['change-school'].handlers.click();
 const tap=id=>docHandlers.click({target:{closest:s=>s.includes('wa.me')&&nodes[id].href?nodes[id]:null}});
 if(school) { select(school);setCep(cep);events.length=0; }
 return {select,setCep,change,tap,nodes,button,events,calls,window,docHandlers,submit:()=>nodes['cep-form'].handlers.submit({preventDefault(){}})};
}
(async()=>{
 for(const [cep,expected] of [['03514001','confirmed'],['03557000','possible'],['01001000','denied']]){
  const t=setup({cep});assert.equal(t.calls.length,0);await t.submit();
  assert.equal(t.events[0][1],'cep_result');assert.equal(t.events[0][2].coverage_status,expected);assert.equal(t.events[0][2].page_type,'transport_2027');
  assert.equal(t.nodes['cep-result'].hidden,false);assert.equal(t.button.disabled,false);assert.equal(t.nodes['cep-input'].disabled,false);
  assert.equal(t.nodes['result-whatsapp'].hidden,expected==='denied');
  assert(!JSON.stringify(t.events).includes(cep));assert(!JSON.stringify(t.events).includes('Test street'));
  if(expected!=='denied'){assert(decodeURIComponent(t.nodes['result-whatsapp'].href).includes('2027'));assert(!decodeURIComponent(t.nodes['result-whatsapp'].href).includes(cep));}
 }
 const invalid=setup({cep:'123'});await invalid.submit();assert.equal(invalid.calls.length,0);assert.equal(invalid.events[0][1],'cep_invalid');
 const retry=setup({failCoverage:true});await retry.submit();assert.equal(retry.events[0][1],'cep_error');assert.equal(retry.nodes['cep-fallback-whatsapp'].hidden,false);await retry.submit();assert.equal(retry.events[1][1],'cep_result');
 for(const opts of [{notFound:true},{failService:true}]){const t=setup(opts);await t.submit();assert.equal(t.events[0][1],'cep_error');assert.equal(t.button.disabled,false);assert.equal(t.nodes['cep-fallback-whatsapp'].hidden,false)}
 const home=setup({page:'home'});await home.submit();assert(!decodeURIComponent(home.nodes['result-whatsapp'].href).includes('2027'));
 const click=setup();const link={id:'result-whatsapp',dataset:{coverageStatus:'confirmed'}};click.docHandlers.click({target:{closest:()=>link}});assert.deepEqual(click.events.map(x=>x[1]),["whatsapp_click","whatsapp_qualified"]);assert.equal(click.events[0][2].click_source,'cep_result');
 click.window.trackSiteEvent('cep_result',{coverage_status:'confirmed',cep:'03514001',address:'secret',link_url:'https://wa.me/private'});assert(!JSON.stringify(click.events).includes('secret'));assert(!JSON.stringify(click.events).includes('03514001'));
 assert.equal(invalid.events[0][2].error_type,'invalid_format');
 assert.equal(retry.events[0][2].error_type,'service_unavailable');
 const missing=setup({notFound:true});await missing.submit();assert.equal(missing.events[0][2].error_type,'not_found');
 const mobile=setup({cep:'03557000'});await mobile.submit();
 mobile.tap('result-whatsapp');
 assert.equal(mobile.events[1][2].coverage_status,'possible');
 mobile.setCep('');
 mobile.tap('without-cep');
 assert.equal(mobile.events[3][2].coverage_status,'not_consulted');
 const campaign=setup({page:'home'});
 campaign.docHandlers.click({target:{closest:s=>s.includes('matriculas-2027')?{classList:{contains:key=>key==='enrollment-link'}}:null}});
 assert.equal(campaign.events.length,1);assert.equal(campaign.events[0][1],'enrollment_click');assert.equal(campaign.events[0][2].click_source,'hero');
 for (const page of ['home','transport_2027','unidade_penha']) {
   const flow=setup({school:null,page});
   await flow.submit();
   assert.equal(flow.calls.length,0);
   flow.select('outside');await flow.submit();
   assert.equal(flow.calls.length,0);
   assert(flow.nodes['school-route'].hidden);
   assert.equal(flow.events[0][1],'school_outside');
   flow.change();flow.select('future');
   assert.equal(flow.events[1][1],'school_future');
   assert.equal(flow.nodes['without-cep'].hidden,false);
   const msg=decodeURIComponent(flow.nodes['without-cep'].href);
   assert(msg.includes('2027') && msg.includes('Colégio da Polícia Militar — Unidade Penha'));
   flow.tap('without-cep');
   assert.equal(flow.events[2][2].click_source,'without_cep');
   assert.equal(flow.events[3][1],'whatsapp_qualified');
   flow.setCep('01001000');await flow.submit();
   for(const id of ['result-whatsapp','without-cep','cep-fallback-whatsapp']){
     assert(flow.nodes[id].hidden);assert(!flow.nodes[id].href);
   }
   flow.setCep('03514001');await flow.submit();
   assert(decodeURIComponent(flow.nodes['result-whatsapp'].href).includes('2027'));
   flow.change();flow.select('confirmed');
   assert.equal(flow.events.at(-1)[1],'school_confirmed');
   assert.equal(flow.nodes['result-address'].textContent,'');
   assert(!flow.nodes['result-whatsapp'].href);
   flow.setCep('03514001');const pending=flow.submit();flow.change();flow.select('outside');await pending;
   assert.equal(flow.events.at(-1)[1],'school_outside');
   assert(!flow.nodes['result-whatsapp'].href);
   assert(!/03514|01001|Test street|Test neighborhood|wa[.]me/.test(JSON.stringify(flow.events)));
 }
 for (const path of ['index.html','colegio-policia-militar-unidade-penha/index.html','matriculas-2027-transporte-escolar-unidade-penha/index.html']) {
   const html=fs.readFileSync(root+path,'utf8');
   assert(!/outras escolas da região|e a escola[.]|um dos destinos|wa[.]me\//.test(html),path);
   const meta=JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0]);
   assert(meta['@graph'].some(x=>x['@type']==='Service' && x.description.includes('somente')));
   assert.equal(html.split('data-school=').length,4);
   assert.equal(html.split('id="cep-form"').length,2);
   assert(html.includes('Somente para alunos da Unidade Penha'));
   assert(html.includes('/analytics.js?v=') && html.includes('/script.js?v='));
   const ids=Array.from(html.matchAll(/ id="([^"]+)"/g),m=>m[1]);
   assert.equal(new Set(ids).size,ids.length);
   for(const m of html.matchAll(/href="#([^"]+)"/g))assert(ids.includes(m[1]),m[1]);
 }
 console.log('PASS: school choices, no CEP, destination, denied links, reset, race, GA4, HTML and metadata');
 console.log('PASS: error types, reset on edit, enrollment link');
 console.log('PASS: 3 coverage outcomes; invalid CEP; missing CEP; network failure; retry; home/2027 context; one click event; no address/CEP in custom events.');
})().catch(e=>{console.error(e);process.exit(1)});
