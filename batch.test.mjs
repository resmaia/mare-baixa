import {strict as assert} from 'node:assert'
import {parse,clean} from './links.mjs'
import {queued,runBatch,stops} from './batch.mjs'
const link='https://www.youtube.com/@candlesan/shorts'
const job={id:'batch1',link,channel:'@candlesan',path:'test',height:1080,format:'MP4',limit:0,batch:true,wait:true}
assert.equal(parse(clean(link+'/?x=1')).canonical,link)
assert.equal(parse(clean('youtube.com/@candlesan/shorts')).channel,job.channel)
assert(!parse('https://www.youtube.com/@candlesan/videos').channel)
assert(!parse('https://www.youtube.com/shorts/M76_JDydoiI').channel)
assert.equal(parse('https://www.youtube.com/shorts/M76_JDydoiI').video,'M76_JDydoiI')
assert.deepEqual(queued([job,{wait:true}]),[job])
assert.deepEqual(queued([{running:true},job]),[])
assert.deepEqual(queued([{batch:true,running:true},{wait:true}]),[])
const ids=Array.from({length:38},(_,n)=>String(n).padStart(11,'0'))
let calls=[],ticks=0
const noop=()=>{}
const invoke=async(cmd,p)=>{
 if(cmd==='shorts_list')return {ids,existing:[ids[0]],folder:'test'}
 assert.equal(p.list,false);assert.equal(p.batch,true);calls.push(p.link)
}
await runBatch(job,invoke,noop,async ms=>{ticks+=ms})
assert.equal(calls.length,37);assert.equal(ticks,360000)
assert.equal(calls[0],'https://www.youtube.com/shorts/'+ids[1])
let attempts=0
await assert.rejects(runBatch(job,async(cmd,p)=>{if(cmd==='download'){attempts++;throw Error('429')}return invoke(cmd,p)},noop,noop),/429/)
assert.equal(attempts,1)
calls=[]
await assert.rejects(runBatch(job,invoke,noop,()=>stops.add(job.id)),/pausado/)
assert.equal(calls.length,1)
calls=[]
let firstEnd,secondStart
await runBatch({...job,limit:2},async(cmd,p)=>{
 if(cmd==='shorts_list')return invoke(cmd,p)
 if(calls.length)secondStart=performance.now()
 await invoke(cmd,p)
 if(calls.length===1){await new Promise(r=>setTimeout(r,300));firstEnd=performance.now()}
},noop)
assert.equal(calls.length,2)
console.log('Intervalo medido em ms',secondStart-firstEnd)
assert(secondStart-firstEnd>=9990)
console.log('Lotes OK')
