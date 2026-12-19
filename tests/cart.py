from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport={'width':920,'height':518})
 page.on('pageerror',lambda e:print(e))
 page.on('console',lambda m:print(m.text[:250]) if m.type=='error' else None)
 page.set_default_timeout(55000)
 page.add_init_script("""for(const key of ["drawElements","drawArrays"]){
 const impl=WebGL2RenderingContext.prototype[key];
 WebGL2RenderingContext.prototype[key]=function(...args){if(!window.fast)impl.apply(this,args)}
}
let callbacks=[],clock=0; window.requestAnimationFrame=cb=>callbacks.push(cb);
 window.advance=n=>{clock=Math.max(clock,performance.now());while(n--){window.fast=true;const queue=callbacks;callbacks=[];clock+=150;queue.forEach(f=>f(clock))}}""")
 page.route('http://localhost:3000/**',lambda r:r.fulfill(path='dist/Manila-Rush.html',content_type='text/html'))
 page.goto('http://localhost:3000/')
 page.wait_for_selector('#merienda canvas',state='attached')
 def step(script):
  print(page.evaluate("""()=>{const click=s=>document.querySelector(s).click();"""+script+""";return [document.querySelector('#speech').innerText,document.querySelector('#earnings').innerText,document.querySelector('#danger').hidden,document.querySelector('footer').innerText]}"""))
 step("click('.cta');advance(1)")
 def drag(a,b):
  def pt(a):
   if type(a)==tuple:return a
   r=page.locator(a).bounding_box()
   return r['x']+r['width']/2,r['y']+r['height']/2
  page.mouse.move(*pt(a));page.mouse.down();page.mouse.move(*pt(b));page.mouse.up()
 drag('.ticket:nth-child(2)','#pan')
 step("advance(9)")
 drag('#pan','#dip1')
 step('advance(1)')
 drag('#dip1',(460,143))
 step('advance(1)')
 step("click('#pay');advance(24)")
 assert '₱30' in page.locator('#earnings').inner_text()
 drag('.ticket:nth-child(4)','#pan')
 step("advance(9)")
 step("click('#side');advance(1)")
 assert '₱40' in page.locator('#earnings').inner_text()
 step("advance(25);click('#danger');advance(73)")
 assert 'Bayad' in page.locator('#side').inner_text()
 step("click('#side');advance(1)")
 assert 'Take' in page.locator('#side').inner_text()
 step("click('#side');advance(1)")
 assert '₱50' in page.locator('#earnings').inner_text()
