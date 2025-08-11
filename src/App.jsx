import React, { useMemo, useState } from 'react'
import { jsPDF } from 'jspdf'

const newId = () => Math.random().toString(36).slice(2)

const emptyScene = () => ({ id: newId(), heading: '', action: '', dialog: '' })
const emptyCharacter = () => ({ id: newId(), name: '', bio: '', goal: '', arc: '' })
const emptyBeat = () => ({ id: newId(), title: '', act: 1, minute: 0, notes: '' })

const structureTargets = (pages, type = 'feature') => {
  const base = {
    inciting: Math.round(pages * 0.1),
    pp1: Math.round(pages * 0.25),
    midpoint: Math.round(pages * 0.5),
    pp2: Math.round(pages * 0.75),
    climax: Math.round(pages * 0.9),
  }
  if (type === 'short') {
    return {
      inciting: Math.max(1, Math.round(pages * 0.15)),
      pp1: Math.max(2, Math.round(pages * 0.33)),
      midpoint: Math.round(pages * 0.5),
      pp2: Math.max(3, Math.round(pages * 0.75)),
      climax: Math.max(3, Math.round(pages * 0.9)),
    }
  }
  return base
}

function slugify(s) {
  return (s || 'GUIÓN').toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, '_').slice(0, 40)
}

function formatScript({ title, author, logline, acts, scenes, characters, type }) {
  const lines = []
  lines.push((title || 'TÍTULO SIN DEFINIR').toUpperCase())
  lines.push('')
  lines.push(`Escrito por ${author || ''}`)
  lines.push('')
  lines.push('LOG LINE:'); lines.push(logline || '')
  lines.push('')
  lines.push(`TIPO: ${type === 'short' ? 'CORTOMETRAJE' : 'LARGOMETRAJE'}`)
  lines.push('\n==== PERSONAJES ====')
  characters.forEach(c => {
    lines.push((c.name || '').toUpperCase())
    if (c.bio) lines.push(`  BIO: ${c.bio}`)
    if (c.goal) lines.push(`  OBJETIVO: ${c.goal}`)
    if (c.arc) lines.push(`  ARCO: ${c.arc}`)
    lines.push('')
  })
  lines.push('==== ESTRUCTURA (ACTOS) ====')
  acts.forEach((a, i) => {
    lines.push(`ACTO ${i + 1}: ${a.summary || ''}`)
    if (a.notes) lines.push(`  Notas: ${a.notes}`)
  })
  lines.push('\n==== ESCENAS ====')
  scenes.forEach((s, i) => {
    lines.push(`\n${i + 1}. ${s.heading || 'ESCENA'}`)
    if (s.action) lines.push(`ACCION: ${s.action}`)
    if (s.dialog) { lines.push('DIALOGO:'); lines.push(s.dialog.toUpperCase()) }
  })
  return lines.join('\n')
}

function downloadTxt(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.txt') ? filename : filename + '.txt'
  a.click()
  URL.revokeObjectURL(url)
}

function downloadPdf(filename, content) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  doc.setFont('courier', 'normal')
  const margin = 56
  const maxWidth = 500
  const lines = doc.splitTextToSize(content, maxWidth)
  let y = margin
  lines.forEach((line) => {
    if (y > 800 - margin) { doc.addPage(); doc.setFont('courier', 'normal'); y = margin }
    doc.text(line, margin, y); y += 16
  })
  doc.save(filename.endsWith('.pdf') ? filename : filename + '.pdf')
}

export default function App() {
  const [workType, setWorkType] = useState('feature') // feature | short
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [targetPages, setTargetPages] = useState(110)
  const [logline, setLogline] = useState('')

  const [characters, setCharacters] = useState([emptyCharacter()])
  const [scenes, setScenes] = useState([emptyScene()])
  const [beats, setBeats] = useState([
    { ...emptyBeat(), title: 'Inciting Incident', act: 1, minute: 10 },
    { ...emptyBeat(), title: 'Plot Point I', act: 1, minute: 25 },
    { ...emptyBeat(), title: 'Midpoint', act: 2, minute: 50 },
    { ...emptyBeat(), title: 'Plot Point II', act: 2, minute: 75 },
    { ...emptyBeat(), title: 'Climax', act: 3, minute: 95 },
  ])
  const [acts, setActs] = useState([
    { summary: 'Presentación del mundo, protagonista y detonante.', notes: '' },
    { summary: 'Confrontación, obstáculos y punto medio.', notes: '' },
    { summary: 'Resolución y clímax.', notes: '' },
  ])

  const [step, setStep] = useState(0) // 0..6
  const [askNext, setAskNext] = useState(false)

  const warnings = useMemo(() => {
    const w = []
    const targets = structureTargets(targetPages || (workType === 'short' ? 12 : 110), workType)
    if (!logline || logline.trim().length < 20) w.push('El logline es muy corto o está vacío (20+ caracteres).')
    const minScenes = workType === 'short' ? 5 : 10
    if (scenes.length < minScenes) w.push(`Pocas escenas. Sugerido: ${minScenes}+`)
    const need = [
      { key: 'Inciting Incident', around: targets.inciting },
      { key: 'Plot Point I', around: targets.pp1 },
      { key: workType === 'short' ? 'Reversal/Turning Point' : 'Midpoint', around: targets.midpoint },
      { key: 'Plot Point II', around: targets.pp2 },
      { key: 'Climax', around: targets.climax },
    ]
    need.forEach(n => {
      const found = beats.find(b => (b.title || '').toLowerCase().includes(n.key.toLowerCase()))
      if (!found) w.push(`Falta ${n.key} (~pág ${n.around}).`)
    })
    return w
  }, [workType, targetPages, logline, scenes, beats])

  const targets = structureTargets(targetPages, workType)

  function next() { setAskNext(true) }
  function proceed() { setAskNext(false); setStep(s => Math.min(6, s + 1)) }

  function initForType(type) {
    setWorkType(type)
    if (type === 'short') {
      const pages = 12
      setTargetPages(pages)
      setBeats([
        { ...emptyBeat(), title: 'Opening Image', act: 1, minute: 1 },
        { ...emptyBeat(), title: 'Inciting Incident', act: 1, minute: Math.max(1, Math.round(pages * 0.15)) },
        { ...emptyBeat(), title: 'Plot Point I', act: 1, minute: Math.max(2, Math.round(pages * 0.33)) },
        { ...emptyBeat(), title: 'Reversal/Turning Point', act: 2, minute: Math.round(pages * 0.5) },
        { ...emptyBeat(), title: 'Dark Night / Stakes Raise', act: 2, minute: Math.round(pages * 0.7) },
        { ...emptyBeat(), title: 'Climax', act: 3, minute: Math.max(3, Math.round(pages * 0.9)) },
        { ...emptyBeat(), title: 'Resolution / Tag', act: 3, minute: pages },
      ])
      setActs([
        { summary: 'Set-up breve: mundo, protagonista, detonante.', notes: '' },
        { summary: 'Desarrollo compacto: complicaciones y reversal.', notes: '' },
        { summary: 'Clímax y resolución concisa.', notes: '' },
      ])
    } else {
      const pages = 110
      setTargetPages(pages)
      setBeats([
        { ...emptyBeat(), title: 'Inciting Incident', act: 1, minute: 10 },
        { ...emptyBeat(), title: 'Plot Point I', act: 1, minute: 25 },
        { ...emptyBeat(), title: 'Midpoint', act: 2, minute: 50 },
        { ...emptyBeat(), title: 'Plot Point II', act: 2, minute: 75 },
        { ...emptyBeat(), title: 'Climax', act: 3, minute: 95 },
      ])
      setActs([
        { summary: 'Presentación del mundo, protagonista y detonante.', notes: '' },
        { summary: 'Confrontación, obstáculos y punto medio.', notes: '' },
        { summary: 'Resolución y clímax.', notes: '' },
      ])
    }
  }

  function exportTXT() {
    const content = formatScript({ title, author, logline, acts, scenes, characters, type: workType })
    downloadTxt(slugify(title || 'GUION') + '.txt', content)
  }
  function exportPDF() {
    const content = formatScript({ title, author, logline, acts, scenes, characters, type: workType })
    downloadPdf(slugify(title || 'GUION') + '.pdf', content)
  }

  // UI
  return (
    <div>
      <div className="header">
        <div className="container flex" style={{gap:12, alignItems:'center'}}>
          <div className="h1">EEVI — Generador de Guiones (Syd Field + Corto)</div>
          <div className="flex-right flex">
            <select className="select" style={{width:170}} value={workType} onChange={e => initForType(e.target.value)}>
              <option value="feature">Largometraje</option>
              <option value="short">Cortometraje</option>
            </select>
            <div className="badge">Acto I ~ {Math.round(targetPages*0.25)}</div>
            <div className="badge">Acto II ~ {Math.round(targetPages*0.5)}</div>
            <div className="badge">Acto III ~ {Math.round(targetPages*0.9)}</div>
          </div>
        </div>
      </div>

      <div className="container row mt-16">
        {/* Left column */}
        <div className="grid" style={{gap:16}}>

          {step === 0 && (
            <div className="card">
              <div className="header"><strong>Datos del proyecto</strong></div>
              <div className="body grid grid-3">
                <div className="grid" style={{gap:6}}>
                  <div className="small">Título</div>
                  <input className="input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Título del guion" />
                </div>
                <div className="grid" style={{gap:6}}>
                  <div className="small">Autor/a</div>
                  <input className="input" value={author} onChange={e=>setAuthor(e.target.value)} placeholder="Tu nombre" />
                </div>
                <div className="grid" style={{gap:6}}>
                  <div className="small">Páginas objetivo</div>
                  <input className="input" type="number" min={1} max={140} value={targetPages} onChange={e=>setTargetPages(parseInt(e.target.value || (workType==='short'?'12':'110')))} />
                </div>

                <div className="grid" style={{gap:6}}>
                  <div className="small">Logline</div>
                  <textarea className="textarea" rows={3} value={logline} onChange={e=>setLogline(e.target.value)} placeholder="Protagonista + objetivo + obstáculo + riesgo" />
                </div>

                <div className="flex mt-12" style={{justifyContent:'flex-end'}}>
                  <button className="button" onClick={next}>Continuar ➜</button>
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="card">
              <div className="header"><strong>Personajes</strong></div>
              <div className="body grid" style={{gap:12}}>
                {characters.map((c, i) => (
                  <div className="card" key={c.id}>
                    <div className="body grid grid-3">
                      <input className="input" value={c.name} onChange={e=>setCharacters(prev=>prev.map(x=>x.id===c.id?{...x,name:e.target.value}:x))} placeholder={`#${i+1} Nombre`} />
                      <input className="input" value={c.goal} onChange={e=>setCharacters(prev=>prev.map(x=>x.id===c.id?{...x,goal:e.target.value}:x))} placeholder="Objetivo" />
                      <input className="input" value={c.arc} onChange={e=>setCharacters(prev=>prev.map(x=>x.id===c.id?{...x,arc:e.target.value}:x))} placeholder="Arco" />
                      <textarea className="textarea" rows={2} value={c.bio} onChange={e=>setCharacters(prev=>prev.map(x=>x.id===c.id?{...x,bio:e.target.value}:x))} placeholder="Bio" />
                      <div />
                      <div className="flex" style={{justifyContent:'flex-end'}}>
                        <button className="button" onClick={()=>setCharacters(prev=>prev.filter(x=>x.id!==c.id))}>Eliminar</button>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="flex">
                  <button className="button" onClick={()=>setCharacters(prev=>[...prev, emptyCharacter()])}>+ Agregar personaje</button>
                  <div className="flex-right" />
                  <button className="button" onClick={next}>Continuar ➜</button>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="card">
              <div className="header"><strong>Escaleta (beats)</strong></div>
              <div className="body grid" style={{gap:12}}>
                <div className="grid grid-5" style={{display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:8, fontFamily:'monospace', fontSize:12, opacity:.8}}>
                  <div>Detonante ~{targets.inciting}</div>
                  <div>PP I ~{targets.pp1}</div>
                  <div>{workType==='short'?'Reversal':'Midpoint'} ~{targets.midpoint}</div>
                  <div>PP II ~{targets.pp2}</div>
                  <div>Clímax ~{targets.climax}</div>
                </div>
                {beats.map((b) => (
                  <div className="card" key={b.id}>
                    <div className="body grid grid-4">
                      <input className="input" value={b.title} onChange={e=>setBeats(prev=>prev.map(x=>x.id===b.id?{...x,title:e.target.value}:x))} placeholder="Beat (p.ej. Midpoint)" />
                      <input className="input" type="number" min={1} value={b.act} onChange={e=>setBeats(prev=>prev.map(x=>x.id===b.id?{...x,act:parseInt(e.target.value||'1')}:x))} placeholder="Acto" />
                      <input className="input" type="number" min={0} value={b.minute} onChange={e=>setBeats(prev=>prev.map(x=>x.id===b.id?{...x,minute:parseInt(e.target.value||'0')}:x))} placeholder="Pág/Min" />
                      <input className="input" value={b.notes} onChange={e=>setBeats(prev=>prev.map(x=>x.id===b.id?{...x,notes:e.target.value}:x))} placeholder="Notas" />
                      <div className="flex" style={{justifyContent:'flex-end'}}>
                        <button className="button" onClick={()=>setBeats(prev=>prev.filter(x=>x.id!==b.id))}>Eliminar</button>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="flex">
                  <button className="button" onClick={()=>setBeats(prev=>[...prev, emptyBeat()])}>+ Agregar beat</button>
                  <div className="flex-right" />
                  <button className="button" onClick={next}>Continuar ➜</button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="card">
              <div className="header"><strong>Actos</strong></div>
              <div className="body grid" style={{gap:12}}>
                {acts.map((a, idx) => (
                  <div className="card" key={idx}>
                    <div className="body grid">
                      <div className="badge">{workType==='short'?'MINI-ACTO':'ACTO'} {idx+1}</div>
                      <textarea className="textarea" rows={3} value={a.summary} onChange={e=>setActs(prev=>prev.map((x,i)=>i===idx?{...x,summary:e.target.value}:x))} placeholder="Resumen del acto" />
                      <textarea className="textarea" rows={3} value={a.notes} onChange={e=>setActs(prev=>prev.map((x,i)=>i===idx?{...x,notes:e.target.value}:x))} placeholder="Notas" />
                    </div>
                  </div>
                ))}
                <div className="flex">
                  <div className="flex-right" />
                  <button className="button" onClick={next}>Continuar ➜</button>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="card">
              <div className="header"><strong>Escenas</strong></div>
              <div className="body grid" style={{gap:12}}>
                {scenes.map((s, idx) => (
                  <div className="card" key={s.id}>
                    <div className="body grid">
                      <div className="flex">
                        <div className="badge">#{idx+1}</div>
                        <input className="input" value={s.heading} onChange={e=>setScenes(prev=>prev.map(x=>x.id===s.id?{...x,heading:e.target.value}:x))} placeholder="Cabecera (INT/EXT - LUGAR - DÍA/NOCHE)" />
                        <button className="button" onClick={()=>setScenes(prev=>prev.filter(x=>x.id!==s.id))}>Eliminar</button>
                      </div>
                      <textarea className="textarea" rows={3} value={s.action} onChange={e=>setScenes(prev=>prev.map(x=>x.id===s.id?{...x,action:e.target.value}:x))} placeholder="Acción" />
                      <textarea className="textarea" rows={3} value={s.dialog} onChange={e=>setScenes(prev=>prev.map(x=>x.id===s.id?{...x,dialog:e.target.value.toUpperCase()}:x))} placeholder={'Diálogo (FORMATO:\nNOMBRE PERSONAJE\n(ACOTACIÓN)\nLÍNEA DE DIÁLOGO)'} />
                    </div>
                  </div>
                ))}
                <div className="flex">
                  <button className="button" onClick={()=>setScenes(prev=>[...prev, emptyScene()])}>+ Agregar escena</button>
                  <div className="flex-right" />
                  <button className="button" onClick={next}>Continuar ➜</button>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="card">
              <div className="header"><strong>Escritura & Exportación</strong></div>
              <div className="body grid grid-2">
                <textarea className="textarea" rows={18} readOnly value={formatScript({ title, author, logline, acts, scenes, characters, type: workType })} />
                <div className="grid" style={{gap:8}}>
                  <button className="button" onClick={exportTXT}>Descargar TXT</button>
                  <button className="button" onClick={exportPDF}>Descargar PDF</button>
                </div>
              </div>
            </div>
          )}

          <div className="flex">
            <button className="button" disabled={step===0} onClick={()=>setStep(s=>Math.max(0, s-1))}>← Anterior</button>
            {step < 5 && <button className="button" onClick={next}>Siguiente →</button>}
          </div>
        </div>

        {/* Right column */}
        <div className="grid" style={{gap:16}}>
          <div className="card">
            <div className="header"><strong>Coherencia</strong></div>
            <div className="body">
              {warnings.length === 0 ? (
                <div className="badge" style={{color:'#86efac'}}>Todo coherente por ahora.</div>
              ) : (
                <ul style={{margin:0, paddingLeft:18}}>
                  {warnings.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              )}
            </div>
          </div>
          <div className="card">
            <div className="header"><strong>Puntos de control (Syd Field — {workType === 'short' ? 'CORTO' : 'LARGO'})</strong></div>
            <div className="body grid grid-2" style={{fontFamily:'monospace', fontSize:12, opacity:.85}}>
              <div>Inciting Incident</div><div style={{textAlign:'right'}}>~ pág. {targets.inciting}</div>
              <div>Plot Point I</div><div style={{textAlign:'right'}}>~ pág. {targets.pp1}</div>
              <div>{workType==='short'?'Reversal':'Midpoint'}</div><div style={{textAlign:'right'}}>~ pág. {targets.midpoint}</div>
              <div>Plot Point II</div><div style={{textAlign:'right'}}>~ pág. {targets.pp2}</div>
              <div>Clímax</div><div style={{textAlign:'right'}}>~ pág. {targets.climax}</div>
            </div>
          </div>
        </div>
      </div>

      {askNext && (
        <div className="modal-backdrop" onClick={()=>setAskNext(false)}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div className="h1" style={{fontSize:18, marginBottom:6}}>¿Listo para escribir la siguiente parte?</div>
            <div className="small">Puedes volver atrás cuando quieras, pero avanzar ayuda a mantener el flujo.</div>
            <div className="flex mt-16" style={{justifyContent:'flex-end'}}>
              <button className="button" onClick={()=>setAskNext(false)}>Seguir aquí</button>
              <button className="button" onClick={proceed}>Sí, avanzar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
