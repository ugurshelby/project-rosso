import { chromium } from '@playwright/test'
const b=await chromium.launch()
async function olc(url,etiket){
  const v=[]
  for(let i=0;i<3;i++){
    const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true})
    const p=await ctx.newPage()
    const cdp=await ctx.newCDPSession(p)
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,
      downloadThroughput:(1.6*1024*1024)/8, uploadThroughput:(750*1024)/8})
    await p.goto(url,{waitUntil:'load',timeout:180000})
    const r=await p.evaluate(()=>new Promise(res=>{
      let t=0,el=null
      new PerformanceObserver(l=>{for(const e of l.getEntries()){t=e.startTime;el=e.element}})
        .observe({type:'largest-contentful-paint',buffered:true})
      setTimeout(()=>{
        const fcp=performance.getEntriesByName('first-contentful-paint')[0]
        const font=performance.getEntriesByType('resource').filter(r=>/\.woff2?/.test(r.name)).length
        res({lcp:Math.round(t),fcp:fcp?Math.round(fcp.startTime):null,font,
             el:el?(el.className||el.tagName).toString().slice(0,34):'-'})
      },4500)
    }))
    v.push(r); await ctx.close()
  }
  v.sort((a,b)=>a.lcp-b.lcp)
  const m=v[1]
  console.log(`${etiket.padEnd(18)} LCP medyan=${String(m.lcp).padStart(5)}ms  FCP=${String(m.fcp).padStart(4)}ms  font=${m.font}  [${v.map(x=>x.lcp).join(', ')}]`)
  console.log(`                   LCP elemani: ${m.el}`)
  return m.lcp
}
console.log('CANLI URETIM — 4x CPU + Slow 4G · 390x844 · 3 tur, medyan\n')
const l=await olc('https://project-rosso.vercel.app/','landing /')
const pr=await olc('https://project-rosso.vercel.app/pricing','pricing (kontrol)')
console.log(`\nKABUL KRITERI: LCP < 2500ms  ->  ${l<2500?'✅ GECTI':'❌ KALDI'} (${l}ms)`)
console.log(`landing/pricing orani: ${(l/pr).toFixed(2)}x  (M0'da 2.9x idi)`)
await b.close()
