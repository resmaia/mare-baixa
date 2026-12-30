const macOS = /Macintosh/.test(navigator.userAgent)
import {Mark,Hero,Icon,Empty} from './Visual.jsx'
import {queued,runBatch,stops} from './batch.mjs'
import {useNotices,Reveal} from './Notices.jsx'
import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {invoke} from '@tauri-apps/api/core'
import {listen} from '@tauri-apps/api/event'
import './style.css'
import {parse, clean} from './links.mjs'
function Capture({path,D,active,setActive,A,completed}){
 const [rows,setRows]=useState([]),[source,pick]=useState(''),[fps,Fps]=useState(30),[size,Size]=useState(1080),[audio,Audio]=useState(true),[gpu,Gpu]=useState(true),[msg,M]=useState(''),[secs,T]=useState(0),[ready,R]=useState(false)
 function refresh(){M('');pick('');invoke('sources').then(setRows).catch(e=>M(String(e)))}
 useEffect(()=>{refresh();const l=listen('capture-status',e=>setActive(e.payload));l.then(()=>R(true));return ()=>{l.then(fn=>fn())}},[])
 useEffect(()=>{if(active!=='Recording')return;const t=setInterval(()=>T(s=>s+1),1000);return ()=>clearInterval(t)},[active])
 async function start(){
   T(0);M('');setActive('Starting')
   try{const title=await invoke('record',{source,path,fps,size,audio,gpu})
    const job={id:crypto.randomUUID(),title,path,file:path.replace(/[\\/]$/,'')+(macOS?'/':'\\')+title,format:'MP4',status:'Gravação de tela',done:true}
    A(old=>[job,...old].slice(0,100));completed(job,true);M('Salvo em '+job.file)
   }catch(e){M(String(e))}finally{setActive('')}
 }
 async function act(action){try{await invoke('control',{action});if(action==='stop')setActive('Finishing')}catch(e){M(String(e))}}
 const running=active==='Recording',paused=active==='Paused'
 return <><Hero title="Gravar tela"><p className={running?"live":"timer"}>{running?"Gravando":paused?"Pausado":"MP4"} · {new Date(secs*1000).toISOString().slice(11,19)}</p></Hero>
 <section className="panel"><div className="row" style={{alignItems:'end'}}><label>Janela ou monitor<select disabled={!!active} value={source} onChange={e=>pick(e.target.value)}><option value="">Escolha o que gravar</option>{rows.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label><button disabled={!!active} onClick={refresh}>Atualizar lista</button></div>
 <div className="row options"><label>Resolução máxima<select disabled={!!active} value={size} onChange={e=>Size(+e.target.value)}>{[720,1080,2160].map(n=><option key={n} value={n}>{n}p</option>)}</select></label>
 <label>Quadros por segundo<select disabled={!!active} value={fps} onChange={e=>Fps(+e.target.value)}><option>30</option><option>60</option></select></label>
 {!macOS&&<label><input type="checkbox" disabled={!!active} checked={gpu} onChange={e=>Gpu(e.target.checked)}/> Aceleração por hardware</label>}</div>
 <label><input type="checkbox" disabled={!!active} checked={audio} onChange={e=>Audio(e.target.checked)}/> Gravar áudio do sistema (inclui notificações, sem microfone)</label>
 <p><small>{source.startsWith('d:')?'Tudo o que aparecer no monitor será gravado.':'Não minimize a janela durante a gravação.'}</small></p>
 <div className="row dest"><Icon name="folder"/><span>Salvar em</span><b title={path}>{path}</b><button disabled={!!active} onClick={async()=>{const d=await invoke('choose');if(d){D(d);localStorage.path=d}}}>Alterar</button></div></section>
 <div className="row">{!active?<button className="primary" style={{width:210}} disabled={!ready||!source||!path} onClick={start}>● Iniciar gravação</button>:running||paused?<><button onClick={()=>act(paused?'resume':'pause')}>{paused?'Retomar':'Pausar'}</button><button style={{background:'#a63446'}} onClick={()=>act('stop')}>Finalizar e salvar</button></>:<b>{active==='Starting'?'Iniciando…':'Salvando MP4…'}</b>}<span className="space"/><button onClick={()=>invoke('open',{path})}><Icon name="folder"/>Abrir pasta</button></div>
 {msg&&<small>{msg}</small>}</>
}
function App(){
 const {completed,banner,settings}=useNotices()
 const [capture,C]=useState(false),[active,setActive]=useState('')
 const [updating,U]=useState(false),[notice,N]=useState("")
 const [link,L]=useState(''),[format,F]=useState('MP4'),[height,H]=useState(1080),[list,S]=useState(false),[path,D]=useState(localStorage.path||''),[history,B]=useState(false),[jobs,J]=useState([]),[past,A]=useState(JSON.parse(localStorage.past||'[]')),[ready,R]=useState(false)
 const [limit,Limit]=useState(0)
 let {video,playlist,tiktok,instagram,post,vimeo,channel}=parse(link)
 const [igMode,I]=useState('Todos')
 const mode=post?igMode:format
 function paste(value){const next=clean(value);L(next);I('Todos');S(false)}
 function patch(id,data){J(old=>old.map(j=>j.id===id?{...j,...data}:j))}
 useEffect(()=>{
 if(!path)invoke('folder').then(D)
 listen('progress',({payload:{id,line}})=>{
 let v=line.slice(2).trim()
 if(line.startsWith('T:'))patch(id,{title:v,status:'Preparando…',percent:0})
 else if(line.startsWith('P:'))patch(id,{percent:parseFloat(v)||0,status:v.replace('ETA','Restam')})
 else patch(id,{status:'Arquivo salvo',percent:100})
 }).then(()=>R(true))
 },[])
 useEffect(()=>{localStorage.past=JSON.stringify(past.map(j=>parse(j.link).vimeo?{...j,link:undefined}:j))},[past])
 useEffect(()=>{
 if(!ready)return
 queued(jobs).forEach(j=>{
 patch(j.id,{wait:false,running:true,status:parse(j.link).vimeo?'Consultando o Vimeo…':parse(j.link).instagram?'Consultando o Instagram…':parse(j.link).tiktok?'Consultando o TikTok…':'Consultando o YouTube…'})
 if(j.batch){
 runBatch(j,invoke,patch).then(result=>{
 const data={...result,done:true,running:false,percent:100,status:'Concluído',position:''}
 patch(j.id,data);completed({...j,...data})
 }).catch(e=>{stops.delete(j.id);patch(j.id,{running:false,error:true,stopping:false,status:e.message||String(e)})})
 return
 }
 invoke('download',j).then(saved=>{
 const folder=j.list?j.path:parse(j.link).instagram&&!/\.(mp4|jpg|mp3|wav)$/i.test(saved)?saved:null
 const result={done:true,running:false,status:'Concluído',percent:100,folder,file:folder?null:saved}
 patch(j.id,result)
 completed({...j,...result})
 }).catch(e=>patch(j.id,{running:false,error:true,status:String(e)}))
 })
 const done=jobs.filter(j=>j.done)
 if(done.length){A(a=>[...done,...a].slice(0,100));J(a=>a.filter(j=>!j.done))}
 },[jobs,ready])
 function add(j){J(a=>[...a,{...j,id:crypto.randomUUID(),wait:true,error:false,status:'Na fila',percent:0}]);B(false)}
 let rows=history?past:jobs
 const clearDialog=React.useRef(null)
 const prefs=React.useRef(null)
 const platform=channel?'YouTube Shorts':instagram?'Instagram':vimeo?'Vimeo':tiktok?'TikTok':video||playlist?'YouTube':''
 const canStart=!updating&&ready&&platform&&path
 function submit(){if(!canStart)return;add({link,format:mode,height,batch:!!channel,channel,limit,list:!!channel||!!playlist&&(list||!video),path,title:channel||link});paste('')}
 return <main><header><div className="brand"><Mark/><span>Maré <strong>Baixa</strong><small>Sunset Edition</small></span></div><nav>
 <button disabled={!!active} className={!history&&!capture?'on':''} onClick={()=>{C(false);B(false)}}><Icon name="down"/>Downloads{jobs.length>0&&<i>{jobs.length}</i>}</button>
 <button className={capture?'on':''} onClick={()=>C(true)}><Icon name="record"/>Gravar tela</button>
 <button disabled={!!active} className={history&&!capture?'on':''} onClick={()=>{C(false);B(true)}}><Icon name="clock"/>Histórico</button>
 </nav><button className="gear" title="Configurações" aria-label="Configurações" onClick={()=>prefs.current.showModal()}><Icon name="settings"/></button></header>
 {banner}
 <div className="page" key={capture?'rec':history?'past':'get'}>
 {capture?<Capture completed={completed} path={path} D={D} active={active} setActive={setActive} A={A}/>:<>
 {history?<Hero title="Histórico"><p>Downloads e gravações salvos neste computador</p></Hero>:<>
 <Hero title="Novo download"><p>YouTube <span>•</span> Instagram <span>•</span> TikTok <span>•</span> Vimeo</p></Hero>
 <section className="panel"><div className={'entry row '+(platform?'valid':'')}>
 <Icon name={platform?'check':'link'}/><input aria-label="Link do vídeo, publicação ou canal" placeholder="Cole o link de um vídeo, post ou canal de Shorts" value={link} onChange={e=>paste(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')submit()}}/>
 {platform&&<em key={platform}>{platform}</em>}
 {link?<button title="Limpar link" aria-label="Limpar link" onClick={()=>paste('')}>×</button>:<button onClick={async()=>{try{paste(await navigator.clipboard.readText())}catch{document.querySelector('.entry input').focus();document.querySelector(".entry input").placeholder="Use Ctrl + V para colar o link"}}}><Icon name="paste"/>Colar</button>}</div>
 {link&&!platform&&<small className="error">Confira o link. Use um vídeo, post, playlist ou a aba Shorts do canal.</small>}
 <div className="row options">{video&&!tiktok&&!instagram&&!vimeo&&<img key={video} className="thumb" alt="Prévia do vídeo" src={'https://i.ytimg.com/vi/'+video+'/mqdefault.jpg'}/>}
 <label>Formato<select value={mode} onChange={e=>(post?I:F)(e.target.value)}>{post&&<option value="Todos">Fotos e vídeos</option>}{['MP4','MP3','WAV'].map(f=><option key={f}>{f}</option>)}</select></label>
 <label>Qualidade máxima<select disabled={mode!=='MP4'} value={mode==='MP4'?height:0} onChange={e=>H(+e.target.value)}>{mode==='MP4'?[2160,1440,1080,720,480,360].map(h=><option value={h} key={h}>{h}p {h===2160?'· 4K':h===1440?'· 2K':''}</option>):<option value="0">{mode==='Todos'?'Melhor disponível':'Melhor áudio'}</option>}</select></label>
 <button className="primary" disabled={!canStart} onClick={submit}><Icon name="down"/>{channel?"Baixar lote":"Baixar"}</button></div>
 {channel&&<div className="row options"><label>Novos Shorts<select value={limit} onChange={e=>Limit(+e.target.value)}>{[0,5,10,20,50,100].map(n=><option key={n} value={n}>{n?'Até '+n:'Todos'}</option>)}</select></label><div style={{flex:2,minWidth:0}}><b>{channel}</b><small>Pausa de 10 s entre Shorts. Os já salvos serão ignorados.</small></div></div>}
 {post&&<p>{mode==='Todos'?'Fotos e vídeos serão salvos na ordem do post.':'Somente os vídeos serão processados.'}</p>}
 {playlist&&<p><input type="checkbox" checked={!video||list} disabled={!video} onChange={e=>S(e.target.checked)}/> Baixar playlist inteira</p>}
 <div className="row dest"><Icon name="folder"/><span>Salvar em</span><b title={path}>{path}</b><button onClick={async()=>{let d=await invoke('choose');if(d){D(d);localStorage.path=d}}}>Alterar</button></div></section></>}
 <div className={history?"row queue past":"row queue"}><h2>{history?"Recentes":"Fila de downloads"}</h2><i>{rows.length}</i><span className="space"/>{history&&past.length>0?<button onClick={()=>{clearDialog.current.showModal()}}>Limpar histórico</button>:<button onClick={()=>invoke('open',{path})}><Icon name="folder"/>Abrir pasta</button>}</div>
 {!rows.length&&<Empty history={history}/>}
 {rows.map(j=><section className="task" key={j.id}><div className="row"><em>{j.format}</em><b title={j.title}>{j.title}</b>{j.batch&&j.folder&&!j.done&&<Reveal job={j}/>}{j.batch&&j.running&&<button disabled={j.stopping} onClick={()=>{stops.add(j.id);patch(j.id,{stopping:true})}}>{j.stopping?'Pausando…':'Pausar lote'}</button>}{j.error&&parse(j.link).vimeo&&<button onClick={()=>invoke("open_vimeo",{link:j.link}).catch(e=>patch(j.id,{status:String(e)}))}>Abrir no Vimeo ↗</button>}{j.error?<button onClick={()=>{J(a=>a.filter(x=>x.id!==j.id));add(j.batch?{...j,limit:j.remaining??j.limit,position:null,summary:null}:j)}}>{j.batch?'Retomar':'Tentar de novo'}</button>:j.done?<Reveal job={j}/>:null}</div>{j.batch&&j.summary&&<small>{j.running&&j.position&&!j.status.startsWith("Próximo Short")?"Short "+j.position+" · ":""}{j.summary}</small>}<small className={j.error?"error":j.done?"done":""}>{j.status}</small>{j.running&&<div className="meter">{j.batch&&j.total>0&&<label>Lote <progress className="total" max={j.total} value={j.processed||0}/><span>{j.processed||0}/{j.total}</span></label>}{!j.status.startsWith("Próximo Short")&&<label>Arquivo <progress aria-label="Progresso do arquivo" max="100" value={j.percent||undefined}/><span>{j.percent?Math.round(j.percent)+"%":"…"}</span></label>}</div>}</section>)}
</>}</div>
 <footer><span>Use apenas conteúdo autorizado.</span><span className="space"/><span>Maré Baixa - Sunset Edition · 0.9.1</span></footer>
 <dialog ref={clearDialog} aria-label="Limpar histórico"><h2>Limpar o histórico?</h2><p>Seus arquivos continuam salvos no computador.</p><div className="row"><span className="space"/><button onClick={()=>clearDialog.current.close()}>Cancelar</button><button onClick={()=>{A([]);clearDialog.current.close()}}>Limpar histórico</button></div></dialog>
 <dialog ref={prefs} aria-label="Configurações"><div className="row"><h2>Configurações</h2><span className="space"/><button aria-label="Fechar" onClick={()=>prefs.current.close()}>×</button></div>
 {settings}
 <div className="row engine"><div><b>Motor de download</b><small>Atualize o yt-dlp se um site parar de funcionar.</small></div><span className="space"/><button disabled={!!active||updating||jobs.some(j=>j.running||j.wait)} onClick={async()=>{U(true);N("");try{N(await invoke("update_engine"))}catch(e){N(String(e))}finally{U(false)}}}>{updating?"Atualizando…":macOS?"Sobre atualizações":"Atualizar"}</button></div>{notice&&<small role="status">{notice}</small>}</dialog></main>
}
createRoot(document.getElementById('root')).render(<App/>)



