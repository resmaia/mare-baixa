import assert from 'node:assert/strict'
import {clean,parse} from './links.mjs'
const get = s=>parse(clean(s))
const video='https://www.tiktok.com/@scout2015/video/6718335390845095173'
for(const s of [video,video+'?is_from_webapp=1', 'Veja aqui: https://vm.tiktok.com/Zabcdef/ legal', 'https://vt.tiktok.com/ZSabcde/', 'www.tiktok.com/t/Zabcd123/', 'https://m.tiktok.com/@abc.xy/video/1234567890123456789']) assert.equal(get(s).tiktok,true,s)
for(const s of ['https://www.tiktok.com/@perfil','https://tiktok.com','https://www.tiktok.com.evil.org/@abc/video/123456789012345','https://tiktok.com@evil.org/t/abcde','https://example.org','https://vm.tiktok.com/', 'https://www.tiktok.com/@abc/photo/123456789012345']) assert.deepEqual(get(s),{},s)
for(const s of ['https://youtu.be/aqz-KE-bpKQ','https://www.youtube.com/watch?v=aqz-KE-bpKQ','https://youtube.com/shorts/aqz-KE-bpKQ']) assert.equal(get(s).video,'aqz-KE-bpKQ')
assert.equal(get('https://youtube.com/playlist?list=PLabcdef').playlist,'PLabcdef')
assert.equal(clean('Assista! '+video+' ...'),video)
console.log('18 testes OK')
for(const type of ['p','reel','reels','tv'])assert(get('Confira https://instagram.com/jose/'+type+'/AbcDef01234/?igsh=123').instagram)
for(const p of ['share/reel/AbcDef01234','stories/name/123456','name','explore'])assert(!get('https://instagram.com/'+p).instagram)
assert.equal(clean('https://instagram.com/p/AbcDef01234/?img_index=2'),'https://www.instagram.com/p/AbcDef01234/')
assert.equal(get('https://www.instagram.com/reel/AbcDef01234/').post,false)
assert.equal(get('https://instagram.com.evil.org/p/AbcDef01234/').instagram,undefined)
console.log('11 testes Instagram OK')
import {player,select} from './src-tauri/distrib/vimeo.mjs'
for(const path of ['76979871','channels/staffpicks/76979871','groups/a/videos/76979871','showcase/123/video/76979871','album/456/video/76979871'])assert.equal(get('https://vimeo.com/'+path+'?share=copy').video,'76979871')
assert.equal(clean('Veja: https://player.vimeo.com/video/76979871?h=aabbccdd11&autoplay=1'),'https://player.vimeo.com/video/76979871?h=aabbccdd11')
assert.equal(player(clean('www.vimeo.com/76979871/aabbccdd11')).searchParams.get('h'),'aabbccdd11')
for(const url of ['https://vimeo.com.evil.org/123','https://vimeo.com/users','https://player.vimeo.com/123','https://vimeo.com/channels/foo','https://vimeo.com/123?h=bad!'])assert(!get(url).vimeo)
const html=src=>'<script>window.playerConfig = '+JSON.stringify({video:{id:1,title:'A/B'},request:{files:{progressive:[{height:720,url:src}]}}})+'</script>'
assert.equal(select(html('https://a.vimeocdn.com/a.mp4'),'1',720).title,'A B')
assert.throws(()=>select(html('https://example.org/a.mp4'),'1',720))
assert.throws(()=>select(html('https://a.vimeocdn.com/a.mp4'),'2',720))
console.log('15 testes Vimeo OK')
import {accessIssue} from './src-tauri/distrib/vimeo.mjs'
assert.equal(accessIssue("We couldn't verify the security of your connection.",401),'connection')
assert.equal(accessIssue('Access denied',403),'denied')
assert.equal(accessIssue('ok',200),null)
console.log('3 testes de acesso OK')
