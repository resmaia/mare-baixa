export function parse(s) {
  try {
    const u = new URL(s)
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || u.port) return {}
    const host = u.hostname, path = u.pathname
    if (['instagram.com','www.instagram.com','m.instagram.com'].includes(host)) {
      const m=/^\/(?!share\/)(?:[\w.]+\/)?(p|reels?|tv)\/([\w-]{5,24})\/?$/.exec(path)
      if(!m)return {}
      const type=m[1]==='reels'?'reel':m[1]
      return {instagram:true,post:type==='p',video:m[2],canonical:'https://www.instagram.com/'+type+'/'+m[2]+'/'}
    }
    if (['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(host)) {
      const embedded=host==='player.vimeo.com'
      const m=(embedded ? /^\/video\/(\d+)\/?$/ : /^\/(?:(?:channels\/[\w.-]+|groups\/[\w.-]+\/videos|(?:showcase|album)\/\d+\/video)\/)?(\d+)(?:\/([a-zA-Z0-9]{6,64}))?\/?$/).exec(path)
      if(!m)return {}
      const hash=m[2]||u.searchParams.get('h')
      if(hash&&!/^[a-zA-Z0-9]{6,64}$/.test(hash))return {}
      return {vimeo:true,video:m[1],canonical:embedded?'https://player.vimeo.com/video/'+m[1]+(hash?'?h='+hash:''):'https://vimeo.com/'+m[1]+(hash?'/'+hash:'')}
    }
    const short = ['vt.tiktok.com', 'vm.tiktok.com'].includes(host)
    if (short || ['tiktok.com','www.tiktok.com','m.tiktok.com'].includes(host)) {
      const full = /^\/@[\w.-]+\/video\/(\d{10,24})\/?$/.exec(path)
      const code = (short ? /^\/([\w-]{4,64})\/?$/ : /^\/t\/([\w-]{4,64})\/?$/).exec(path)
      if (short ? !code : !full && !code) return {}
      return {tiktok:true, video:(full || code)[1]}
    }
    if (!['www.youtube.com','youtube.com','m.youtube.com','music.youtube.com','youtu.be'].includes(host)) return {}
    if(host!=='youtu.be'){
      const channel=/^\/(@[\p{L}\p{N}_.-]{1,50}|channel\/UC[\w-]{22})\/shorts\/?$/u.exec(decodeURI(path))?.[1]
      if(channel)return {channel,canonical:'https://www.youtube.com/'+channel+'/shorts'}
    }
    const q=u.searchParams, p=path.split('/')
    const id=host==='youtu.be'?p[1]:q.get('v')||(['shorts','live','embed'].includes(p[1])?p[2]:'')
    return {video:/^[\w-]{11}$/.test(id||'')?id:null,playlist:q.get('list')}
  } catch { return {} }
}
export function clean(text) {
  const raw = text.trim()
  const candidate = raw.match(/(?:^|[\s(<])((?:https?:\/\/)?(?:(?:www|m|vm|vt|player)\.)?(?:tiktok|instagram|vimeo|youtube)\.com\/[^\s<>]+)/i)?.[1]
  if (!candidate) return raw
  const url = withProtocol(candidate.replace(/[.,;!?)\]…]+$/u,''))
  return parse(url).canonical || (parse(url).tiktok ? url : raw)
}

function withProtocol(s) {
  return /^https?:/i.test(s) ? s : 'https://'+s
}
