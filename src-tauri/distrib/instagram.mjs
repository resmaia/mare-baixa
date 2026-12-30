import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {join, dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {mkdir, mkdtemp, rm, writeFile, stat, copyFile, constants} from 'node:fs/promises'

const tools=dirname(fileURLToPath(import.meta.url))
const run=promisify(execFile)
async function yt(args) {
 const {stdout}=await run((process.platform==='darwin'?join(tools,'yt-dlp'):join(tools,'..','yt-dlp.exe')),['--ignore-config','--encoding','utf-8','--ffmpeg-location',tools,'--socket-timeout','20','--retries','2',...args],{windowsHide:true,maxBuffer:32*1024*1024})
 return stdout
}
export function plan(data,mode) {
 const items=data.entries??[data]
 if(!items.length || (data.playlist_count && data.playlist_count!==items.length)) throw Error('Lista incompleta')
 const result=items.map((item,i)=>{
   const movie=!!item.formats?.length
   if(!movie && (!item.thumbnail || item.duration)) throw Error('Item indisponível')
   return {item,movie,num:String(i+1).padStart(2,'0')}
 }).filter(x=>mode==='Todos'||x.movie)
 if(!result.length) throw Error('Sem vídeo')
 return result
}
async function photo(item,file) {
 const url=new URL(item.thumbnail)
 if(url.protocol!=='https:'||!/(^|\.)(cdninstagram\.com|fbcdn\.net|instagram\.com)$/.test(url.hostname))throw Error('Origem inválida')
 const response=await fetch(url,{redirect:'error',headers:{Referer:'https://www.instagram.com/'},signal:AbortSignal.timeout(45000)})
 if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))throw Error('Foto indisponível')
 const bytes=Buffer.from(await response.arrayBuffer())
 if(bytes.length<100)throw Error('Foto incompleta')
 if(bytes[0]===255 && bytes[1]===216)await writeFile(file,bytes)
 else {await writeFile(file+'.bin',bytes);await run(join(tools,process.platform==='darwin'?'ffmpeg':'ffmpeg.exe'),['-loglevel','error','-i',file+'.bin','-frames:v','1','-q:v','2',file],{windowsHide:true})}
}
async function video(item,mode,height,dir,file){
 const meta=join(dir,'meta.json')
 await writeFile(meta,JSON.stringify(item))
 const args=['--load-info-json',meta,'--no-playlist','--no-simulate','-o',join(dir,'video.%(ext)s')]
 if(mode==='Todos'||mode==='MP4'){if(mode==='Todos')height=9999;
   args.push('-S','res:'+height+',vcodec:h264,acodec:aac','--merge-output-format','mp4','--remux-video','mp4')
   if(mode==='MP4')args.push('-f','bv[width<='+height+']+ba/bv[height<='+height+']+ba/b[width<='+height+']/b[height<='+height+']/b[width<=?'+height+'][height<=?'+height+']')
 }else args.push('-x','--audio-format',mode.toLowerCase(),'--audio-quality','0')
 await yt(args)
}
export async function save(data,code,dest,mode,height,savePhoto=photo){
 const list=plan(data,mode)
 const folder=join(dest,'Instagram - '+code)
 await mkdir(folder,{recursive:true})
 console.log('T:Instagram · '+code+' · '+list.length+(list.length===1?' item':' itens'))
 let done=0, last
 for(const {item,movie,num} of list){
   const ext=movie?(mode==='Todos'?'mp4':mode.toLowerCase()):'jpg'
   const name=num+(mode==='MP4'?'-max'+height+'p':'')+'.'+ext
   const target=join(folder,name)
   const dir=await mkdtemp(join(tmpdir(),'mare-ig-'))
   try{
     const file=join(dir,movie?'video.'+ext:'foto.jpg')
     if(movie)await video(item,mode,height,dir,file)
     else await savePhoto(item,file)
     if(!(await stat(file)).size)throw Error('Arquivo vazio')
     try{await copyFile(file,target,constants.COPYFILE_EXCL)}
     catch(e){if(e.code!=='EEXIST'||!(await stat(target)).size)throw e}
     last=target;done++
     console.log('P:'+Math.floor(done/list.length*100)+'% · '+done+' de '+list.length)
   }catch{throw Error('Falha no item '+num+'. '+done+' de '+list.length+' concluídos. Tente novamente.')}
   finally{await rm(dir,{recursive:true,force:true})}
 }
 console.log('F:'+(list.length===1?last:folder))
}
async function main(){
 const [url,dest,mode,h]=process.argv.slice(2)
 const match=/^https:\/\/www\.instagram\.com\/(?:p|reel|tv)\/([\w-]{5,24})\/$/.exec(url)
 if(!match||!['Todos','MP4','MP3','WAV'].includes(mode))throw Error('Link inválido')
 const data=JSON.parse(await yt(['--simulate','--ignore-no-formats-error','--dump-single-json','--',url]))
 await save(data,match[1],dest,mode,Number(h))
}
if(import.meta.main)main().catch(e=>{
 console.error(e.message.startsWith('Falha no item')?e.message:e.message==='Sem vídeo'?'Não há vídeo nesta publicação. Selecione Fotos e vídeos.':'Não foi possível ler toda a publicação. Confira o link e se o Instagram permite acesso sem login.')
 process.exitCode=1
})




