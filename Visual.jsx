import React from 'react'
const paths={
 down:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 record:'M3 5h18v13H3z M8 21h8 M15 11.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 clock:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2',
 settings:'M4 7h5m4 0h7M4 17h10m4 0h2M13 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 folder:'M3 6a1 1 0 0 1 1-1h6l2 2h8a1 1 0 0 1 1 1v11H3zM3 10h18',
 link:'M9 15l6-6m-4-2 2-2a4.25 4.25 0 0 1 6 6l-2 2m-4 4-2 2a4.25 4.25 0 0 1-6-6l2-2',
 paste:'M9 5H5v16h14V5h-4M9 3h6v5H9zM9 12h6m-6 4h4',
 check:'M4 12l5 5L20 6'
}
export function Icon({name}){return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={paths[name]}/></svg>}
export function Waves(){return <svg className="waves" viewBox="0 0 600 160" preserveAspectRatio="none" aria-hidden="true">{Array.from({length:18},(_,i)=><path key={i} d={'M-10 '+(85+i*4)+' Q90 '+(32+i*7)+' 200 '+(108+i*2)+' T410 '+(75+i*4)+' T630 '+(97+i*3)} fill="none" stroke="currentColor" opacity={.3+i*.028}/>)}</svg>}
export function Mark(){return <svg aria-hidden="true" viewBox="0 0 50 46" width="45" height="42"><defs><linearGradient id="sun" x2="0" y2="1"><stop stopColor="#ffe394"/><stop offset="1" stopColor="#ff537d"/></linearGradient></defs><path fill="url(#sun)" d="M5 24a20 20 0 1 1 40 0q-8 4-19 0T5 24"/><path d="M25 9v10m-5-5 5 5 5-5" fill="none" stroke="#251637" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"/><path stroke="#ff8da6" strokeWidth="3.8" fill="none" strokeLinecap="round" d="M5 30q9-5 20 0t20 0"/><path stroke="#57e8da" strokeWidth="3.8" fill="none" strokeLinecap="round" d="M10 37q6-4 15 0t15 0"/></svg>}
export function Hero({title,children}){return <div className="hero"><div className="sky"/><div className="headline"><h1>{title}</h1>{children}</div></div>}
export function Empty({history}){return <article><Waves/><span className="emptyicon"><Icon name={history?'clock':'down'}/></span><b>{history?'Seu histórico está vazio':'Fila vazia'}</b><small>{history?'Downloads e gravações salvos aparecem aqui.':'Cole um link acima para começar.'}</small></article>}
