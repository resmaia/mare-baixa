const macOS = /Macintosh/.test(navigator.userAgent)
import React,{useState} from 'react'
import {invoke} from '@tauri-apps/api/core'

export function useNotices(){
 const [enabled,setEnabled]=useState(localStorage.mareNotify!=='off')
 const [latest,setLatest]=useState(null)
 const [info,setInfo]=useState('')
 function toggle(e){
  const on=e.target.checked
  localStorage.mareNotify=on?'on':'off'
  setEnabled(on);setInfo('')
 }
 function native(title,body){
  if(localStorage.mareNotify==='off')return
  invoke('notify',{title,body}).then(ok=>setInfo(ok?'':'Avisos do sistema indisponíveis. Confira as configurações de notificações.')).catch(()=>setInfo('Aviso disponível apenas no Maré Baixa.'))
 }
 function completed(job,recording=false){
  const title=recording?'Gravação salva':job.batch?'Lote de Shorts concluído':job.list?'Playlist concluída':'Download concluído'
  const body=(job.file||job.folder||job.path).split(/[\\/]/).pop()||'Arquivo salvo'
  setLatest({job,title,body})
  native(title,body)
 }
 const banner=latest&&<div className="row finished" role="status"><strong>✓</strong><div><b>{latest.title}</b><small title={latest.body}>{latest.body}</small></div><Reveal job={latest.job}/><button aria-label="Dispensar aviso" onClick={()=>setLatest(null)}>×</button></div>
 const settings=<div className="row alerts"><label><input type="checkbox" checked={enabled} onChange={toggle}/> Notificações do {macOS?"macOS":"Windows"}</label><button disabled={!enabled} onClick={()=>native('Maré Baixa - Sunset Edition · Teste','Você receberá avisos ao concluir downloads e gravações.')}>Testar aviso</button>{info&&<span>{info}</span>}</div>
 return {completed,banner,settings}
}

export function Reveal({job}){
 const [error,E]=useState('')
 async function open(){
  E('')
  try{await invoke('reveal',{path:job.file||job.folder||job.path})}
  catch(e){E(String(e))}
 }
 return <div><button onClick={open}>{job.file?'Mostrar arquivo':'Abrir pasta'} ↗</button>{error&&<small className="error">{error}</small>}</div>
}


