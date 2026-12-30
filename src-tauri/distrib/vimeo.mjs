export function player(link){
 const u=new URL(link)
 if(!['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(u.hostname))throw Error()
 const m=u.pathname.match(/^\/(?:video\/)?(\d+)(?:\/([a-zA-Z0-9]{6,64}))?\/?$/)
 if(!m)throw Error()
 const key=m[2]||u.searchParams.get('h')
 const p=new URL('https://player.vimeo.com/video/'+m[1])
 if(key)p.searchParams.set('h',key)
 return p
}
export function select(html,id,max){
 const match=html.match(/window\.playerConfig\s*=\s*(\{.*?\})\s*;?\s*<\/script>/s)
 if(!match)throw Error()
 const config=JSON.parse(match[1])
 const files=config.request.files
 if(String(config.video.id)!==id||files.drm||config.request.drm?.enabled)throw Error()
 const hls=files.hls
 const source=hls?.cdns?.[hls.default_cdn]?.url || files.progressive?.filter(x=>x.height<=max).sort((a,b)=>b.height-a.height)[0]?.url
 const url=new URL(source)
 if(url.protocol!=='https:'||url.username||url.password||url.port||!/(^|\.)(vimeocdn\.com|vimeo\.com|akamaized\.net)$/.test(url.hostname))throw Error()
 const title=String(config.video.title||'Vimeo').replace(/[%<>:"/\\|?*\x00-\x1f]/g,' ').replace(/\s+/g,' ').trim().slice(0,100)||'Vimeo'
 return {title,id,url:url.href}
}
export function accessIssue(html,status){
 if(/couldn.t verify the security of your connection/i.test(html))return 'connection'
 if(status===401||status===403)return 'denied'
 return null
}
if(import.meta.main){
 try{
 const p=player(process.argv[2])
 const r=await fetch(p,{redirect:'error',signal:AbortSignal.timeout(18000)})
 const html=await r.text()
 const issue=accessIssue(html,r.status)
 if(issue)console.log(JSON.stringify({issue}))
 else if(!r.ok)throw Error()
 else console.log(JSON.stringify(select(html,p.pathname.split('/').pop(),Number(process.argv[3]))))
 }catch{process.exitCode=1}
}
