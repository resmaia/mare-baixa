export const stops=new Set()
export function queued(jobs){
 const active=jobs.filter(j=>j.running)
 const waiting=jobs.filter(j=>j.wait)
 if(active.some(j=>j.batch))return []
 if(waiting[0]?.batch)return active.length?[]:waiting.slice(0,1)
 return waiting.slice(0,Math.max(0,2-active.length)).filter(j=>!j.batch)
}
export async function runBatch(job,invoke,patch,sleep=ms=>new Promise(r=>setTimeout(r,ms))){
 const state=data=>patch(job.id,data)
 const {ids,existing,folder}=await invoke('shorts_list',{link:job.link,path:job.path,format:job.format,height:job.height})
 const known=new Set(existing)
 const fresh=ids.filter(id=>!known.has(id))
 const skipped=ids.length-fresh.length
 const todo=fresh.slice(0,job.limit||fresh.length)
 let saved=0,failed=0
 const summary=()=>[saved+(saved===1?' novo':' novos'),skipped?skipped+(skipped===1?' já salvo':' já salvos'):'',failed?failed+(failed===1?' indisponível':' indisponíveis'):''].filter(Boolean).join(' · ')
 state({folder,total:todo.length,processed:0,summary:ids.length+(ids.length===1?' encontrado · ':' encontrados · ')+summary(),percent:0})
 function check(){if(stops.has(job.id))throw Error('Lote pausado. '+summary())}
 try{
 for(const [i,key] of todo.entries()){
 check()
 if(i){
  for(let n=10;n>0;n--){
   state({status:'Próximo Short em '+n+' s',percent:0})
   await sleep(1000)
   check()
  }
 }
 const pos=(i+1)+' de '+todo.length
 state({title:'Shorts · '+job.channel,status:'Consultando o YouTube…',percent:0,position:pos})
 try{
   await invoke('download',{id:job.id,link:'https://www.youtube.com/shorts/'+key,path:folder,format:job.format,height:job.height,list:false,batch:true})
   saved++;state({remaining:job.limit?job.limit-saved:0})
 }catch(e){
   if(/429|403|limite|limitou|recusou/i.test(String(e))||!/private video|video has been removed|video unavailable|members.only/i.test(String(e)))throw e
   failed++
 }
 state({processed:i+1,summary:ids.length+(ids.length===1?' encontrado · ':' encontrados · ')+summary()})
 }
 if(failed)throw Error('Lote parcial. '+summary())
 return {folder,summary:summary(),title:'Shorts · '+job.channel}
 }finally{stops.delete(job.id)}
}


