// End-to-end compatibility regression checks. The repository is served at the
// domain root, as on https://www.coronelangel.com, including its custom 404.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createReadStream, existsSync, statSync, mkdirSync, readdirSync} from 'node:fs';
import {dirname, extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.woff':'font/woff','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.pdf':'application/pdf','.svg':'image/svg+xml'};
// Publications are discovered from disk, so new ones are tested automatically.
const publications = readdirSync(resolve(root,'publications'),{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name).sort();
const pages = ['', 'advisory/', 'contact/', 'privacy/', ...publications.map(p => 'publications/' + p + '/')];
const routes = [...pages, ...pages.map(p => 'es/' + p)];
const pdfs = publications.flatMap(p => readdirSync(resolve(root,'publications',p)).filter(f => f.endsWith('.pdf')).map(f => p + '/' + f));
const report = resolve(root, 'test-results');
mkdirSync(report, {recursive:true});
const server = createServer((req,res) => {
  try {
    const url = new URL(req.url,'http://127.0.0.1');
    const p = resolve(root,decodeURIComponent(url.pathname.slice(1)));
    const notFound = () => {res.writeHead(404,{'Content-Type':mime['.html']});createReadStream(resolve(root,'404.html')).pipe(res);};
    if (p!==root && !p.startsWith(root+sep)) {res.writeHead(403);return res.end();}
    if (!existsSync(p)) return notFound();
    const f = statSync(p).isDirectory()?resolve(p,'index.html'):p;
    if (!existsSync(f)||!statSync(f).isFile()) return notFound();
    res.writeHead(200,{'Content-Type':mime[extname(f)]??'application/octet-stream'});
    createReadStream(f).pipe(res);
  } catch {res.writeHead(400);res.end();}
});
await new Promise((resolveListen,reject) => {server.once('error',reject);server.listen(0,'127.0.0.1',resolveListen);});
const origin='http://127.0.0.1:'+server.address().port;
const site=origin+'/';
const variant=process.argv[2]||'chromium';
try {
  // Static smoke test of mount/path handling is runnable without browser binaries.
  for (const route of routes) {
    const response=await fetch(site+route);
    assert.equal(response.status,200,'Missing page: '+route);
    assert.match(response.headers.get('content-type'),/text\/html/);
    assert.match(await response.text(),/http-equiv="Content-Security-Policy"/,'Missing CSP: '+route);
  }
  for (const pdf of pdfs) {
    const response=await fetch(site+'publications/'+pdf);
    assert.equal(response.status,200,'Missing PDF: '+pdf);
    assert.match(response.headers.get('content-type'),/application\/pdf/);
    const data=Buffer.from(await response.arrayBuffer());
    assert.equal(data.subarray(0,5).toString(),'%PDF-');
  }
  const missing=await fetch(site+'does/not/exist');
  assert.equal(missing.status,404);
  assert.match(await missing.text(),/Page not found/);
  if (variant==='--static') {console.log('PASS: all routes, custom 404 and original PDF URLs.');}
  else {
    const {chromium,firefox,webkit,devices}=require('playwright');
    const variants={
      chrome:{engine:chromium,launch:{channel:'chrome'},context:{viewport:{width:1440,height:1000}}},
      edge:{engine:chromium,launch:{channel:'msedge'},context:{viewport:{width:1440,height:1000}}},
      firefox:{engine:firefox,launch:{},context:{viewport:{width:1440,height:1000}}},
      webkit:{engine:webkit,launch:{},context:{viewport:{width:1440,height:1000}}},
      'android-mobile':{engine:chromium,launch:{},context:devices['Pixel 7']},
      'ios-mobile':{engine:webkit,launch:{},context:devices['iPhone 13']},
      chromium:{engine:chromium,launch:{},context:{viewport:{width:1440,height:1000}}}
    };
    const cfg=variants[variant];assert(cfg,'Unknown target '+variant);
    const browser=await cfg.engine.launch({headless:true,...cfg.launch});
    let page;
    try {
      const context=await browser.newContext({...cfg.context,acceptDownloads:true});
      // Test runs must not be counted as visits.
      await context.route('https://static.cloudflareinsights.com/**',r=>r.abort());
      // The form provider is always faked: tests never send real messages.
      let formOk=true; const sent=[];
      await context.route('https://api.web3forms.com/**',r=>{sent.push(r.request().postData()??'');return r.fulfill({status:formOk?200:500,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({success:formOk})});});
      page=await context.newPage();
      const violations=[];
      await page.exposeFunction('reportViolation',v=>violations.push(v));
      await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>window.reportViolation(e.violatedDirective+' '+e.blockedURI+' on '+location.pathname)));
      const errors=[];
      page.on('pageerror',e=>errors.push('Uncaught JS: '+e.message));
      page.on('response',r=>{const u=new URL(r.url());if(u.origin===origin&&r.status()>=400&&!u.pathname.endsWith('/favicon.ico'))errors.push('HTTP '+r.status()+' '+u.pathname);});
      for (const route of routes) {
        const before=errors.length;
        await page.goto(site+route,{waitUntil:'load'});
        await page.evaluate(async()=>{await document.fonts.ready;});
        await page.locator('h1').waitFor({state:'visible'});
        assert.equal(await page.locator('h1').count(),1,'Expected one page heading');
        for (const image of await page.locator('main img').all()) {
          await image.scrollIntoViewIfNeeded();
          await image.evaluate(async el=>{await el.decode();});
        }
        const s=await page.evaluate(()=>({
          accent:getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
          font:getComputedStyle(document.querySelector('h1')).fontFamily,
          fontReady:document.fonts.check('700 24px Inter')&&Array.from(document.fonts).some(f=>f.family.replace(/["']/g,'')==='Inter'&&f.status==='loaded'),
          viewport:document.documentElement.clientWidth,
          documentWidth:document.documentElement.scrollWidth,
          invalidImages:[...document.images].filter(i=>!i.complete||i.naturalWidth===0).map(i=>i.src),
          css:[...document.querySelectorAll('link[rel=stylesheet]')].map(x=>x.href)
        }));
        assert.equal(s.accent,'#1803cd','Expected approved CSS');
        assert(s.font.includes('Inter')&&s.fontReady,'Expected loaded local Inter font: '+s.font);
        assert(s.documentWidth<=s.viewport+2,'Horizontal overflow: '+JSON.stringify(s));
        assert.deepEqual(s.invalidImages,[],'Broken images');
        assert(s.css.some(u=>/styles\.css\?v=[a-f0-9]{12}$/.test(u)),'Unversioned stylesheet');
        assert.equal(errors.length,before,errors.slice(before).join('\n'));
        const es=route.startsWith('es/');
        assert.equal(await page.locator('html').getAttribute('lang'),es?'es':'en','Wrong page language: '+route);
        const other=await page.locator('.nav .lang').evaluate(a=>a.pathname);
        assert.equal(other,'/'+(es?route.slice(3):'es/'+route),'Wrong language switcher target: '+route);
        const name=route.replaceAll('/','-').replace(/-$/,'')||'home';
        // Taking a screenshot injects a <style> in WebKit, which the CSP rightly blocks.
        // Violations raised by the page itself are already recorded at this point.
        await page.waitForTimeout(100);
        const real=violations.length;
        await page.screenshot({path:resolve(report,variant+'-'+name+'.png'),fullPage:true});
        await page.waitForTimeout(100);
        violations.length=real;
        const size=page.viewportSize();
        await page.setViewportSize({width:320,height:800});
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
        assert(overflow<=0,'Horizontal overflow at 320px on /'+route+': '+overflow+'px');
        await page.setViewportSize(size);
        console.log('PASS '+variant+' '+route+' '+s.viewport+'px, CSS and fonts loaded.');
      }
      // Verify contact navigation and selected service; never submit real/external data.
      for (const [prefix,label,done] of [['',/CI\/CD Modernization Assessment/,/Thank you/],['es/',/Evaluación de modernización CI\/CD/,/Gracias/]]) {
        await page.goto(site+prefix+'advisory/');
        await page.locator('a[href="../contact/?service=delivery-governance"]').click();
        await page.waitForURL('**/'+prefix+'contact/?service=delivery-governance');
        assert.match(await page.locator('#selected-service').innerText(),label);
        assert(await page.locator('#linkedin-contact a').isVisible(),'Real LinkedIn fallback missing.');
        assert.equal(await page.locator('select[name=inquiry_type]').inputValue(),'CI/CD','Service not preselected');
        await page.locator('input[name=name]').fill('QA');
        await page.locator('input[name=email]').fill('qa@example.com');
        await page.locator('textarea[name=message]').fill('Automated check');
        const before=sent.length;
        await page.locator('#contact-form button').click();
        await page.locator('#form-status.ok').waitFor();
        assert.match(await page.locator('#form-status').innerText(),done);
        assert.equal(sent.length,before+1,'Expected exactly one submission');
        assert(sent.at(-1).includes('qa@example.com'),'Field missing from submission');
      }
      // A rejected submission keeps the text and shows the fallback message.
      assert.deepEqual(errors,[],'Browser errors: '+errors.join('\n'));
      formOk=false;
      await page.locator('input[name=name]').fill('QA');
      await page.locator('input[name=email]').fill('qa@example.com');
      await page.locator('select[name=inquiry_type]').selectOption('Other');
      await page.locator('textarea[name=message]').fill('Kept text');
      await page.locator('#contact-form button').click();
      await page.locator('#form-status.error').waitFor();
      assert.equal(await page.locator('textarea[name=message]').inputValue(),'Kept text');
      assert.deepEqual(violations,[],'Content Security Policy violations: '+violations.join('\n'));
      console.log('PASS service navigation, contact form success and failure, LinkedIn fallback.');
    } catch(error) {
      if(page) await page.screenshot({path:resolve(report,variant+'-failure.png'),fullPage:true}).catch(()=>{});
      throw error;
    } finally {await browser.close();}
  }
} finally {await new Promise((r)=>server.close(r));}
