import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'
import { Flow, type Actors, type Step } from './Flow'
import { Architecture } from './Architecture'

const themes = [
  { name: 'Air', diagram: 'Architecture' },
  { name: 'Midnight', diagram: 'Orbit' },
  { name: 'Paper', diagram: 'Sequence' },
]
export const steps: Step[] = [
  ['Request a SQL token', 'The Orders API asks the managed identity service in Azure Container Apps for an Azure SQL token. Azure handles the credentials for the API.', '0-1'],
  ['Receive the SQL token', 'Entra ID issues a token for Azure SQL that represents the API’s managed identity. The API did not exchange Alice’s access token to get it.', '1-0'],
  ['Look up order #1042', 'Azure SQL checks the API’s database permissions. The API filters the query by order number and Alice’s verified account so it only returns her order.', '0-2'],
]
export const localSteps: Step[] = [
  ['Request a SQL token', 'On your laptop, the local Orders API uses your signed-in Azure CLI account to request a token for the demo database.', '0-1'],
  ['Receive the developer’s token', 'The token represents you, the developer. Alice is still the customer, but the deployed app’s managed identity is not involved.', '1-0'],
  ['Look up order #1042', 'The API still filters by Alice’s account and order number. Azure SQL checks your developer permissions, so success here does not prove the deployed API can read the table.', '0-2'],
]

export function Preview() {
  const params = new URLSearchParams(location.search)
  const [theme, setTheme] = useState(themes.find(t => t.name === params.get('theme')) ?? themes[0])
  const [diagram, setDiagram] = useState(themes.find(t => t.diagram === params.get('diagram'))?.diagram ?? theme.diagram)

  useEffect(() => {
    history.replaceState(null, '', `?theme=${theme.name}&diagram=${diagram}`)
  }, [theme, diagram])

  return (
    <div className={theme.name}>
      <aside className="review flex flex-wrap items-center justify-center" aria-label="Design preview controls">
        <strong className="hidden md:block">Design preview</strong>
        <div className="options flex" role="group" aria-label="Style presets">
          {themes.map((option, i) => (
            <button key={option.name} aria-pressed={theme === option} onClick={() => {
              setTheme(option)
              setDiagram(option.diagram)
            }}>
              <span>{'ABC'[i]}</span> {option.name}
            </button>
          ))}
        </div>
        <label>Diagram
          <select value={diagram} onChange={event => setDiagram(event.target.value)}>
            {themes.map(t => <option key={t.diagram}>{t.diagram}</option>)}
          </select>
        </label>
      </aside>
      <main>
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={`${import.meta.env.BASE_URL}mark.svg`} width="30" height="30" alt="" />
            Identity Lab
          </div>
          <span>Microsoft Entra ID</span>
        </header>
        <article>
          <div className="lead">
            <p className="kicker">Chapter 04 &nbsp; / &nbsp; Managed Identity</p>
            <h1>One order.<br className="break" /> <em>Two identities.</em></h1>
            <p className="subtitle">How does the Orders API read Alice’s order from Azure SQL without storing a password?</p>
          </div>
          <Player diagram={diagram} script={steps} />
        </article>
      </main>
    </div>
  )
}

type PlayerProps = {
  chapter?: number
  script: Step[]
  actors?: Actors
  diagram?: string
  expanded?: boolean
  local?: boolean
  children?: ReactNode
}

export function Player({ chapter = 3, script, actors, diagram, expanded = false, local, children }: PlayerProps) {
  const [view, setView] = useState(() => {
    try {
      const saved = localStorage.getItem('identity-lab-diagram')
      return saved === 'Sequence' ? 'Sequence' : 'Architecture'
    } catch {
      return 'Architecture'
    }
  })
  const [overviewStep, setOverviewStep] = useState(0)
  const [detailStep, setDetailStep] = useState(0)
  const position = expanded ? detailStep : overviewStep
  const setStep = expanded ? setDetailStep : setOverviewStep
  const step = Math.min(position, script.length - 1)
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const last = step === script.length - 1
  const [title, text] = script[step]

  function changeView(name: string) {
    setView(name)
    try {
      localStorage.setItem('identity-lab-diagram', name)
    } catch {
      // Keep the current selection even when storage is unavailable.
    }
  }

  useLayoutEffect(() => {
    setOverviewStep(0)
    setDetailStep(0)
    setPlaying(false)
    setPaused(false)
  }, [chapter])

  useLayoutEffect(() => {
    setPlaying(false)
    setPaused(false)
  }, [local, expanded])

  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => {
      if (last) setPlaying(false)
      else setStep(step + 1)
    }, 5500)
    return () => clearTimeout(timer)
  }, [step, playing, last, chapter, setStep])

  function seek(index: number) {
    setPlaying(false)
    setPaused(false)
    setStep(index)
  }

  const visual = (
    <div className={`visual ${paused ? 'paused' : ''}`}>
      {(diagram ?? view) === 'Architecture'
        ? <Architecture chapter={chapter} step={step} message={script[step]} local={local} />
        : <Flow key={String(local)} diagram={diagram ?? view} step={step} local={local} actors={actors} script={script} onSeek={seek} />}
    </div>
  )
  const explanation = (
    <div aria-live="polite" aria-atomic="true" className="explanation">
      <h2><span>Step {step + 1} of {script.length}</span>{title}</h2>
      <p>{text}</p>
    </div>
  )
  const controls = (
    <div className="controls flex items-center gap-2" role="group" aria-label="Playback"
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        const next = step + (event.key === 'ArrowLeft' ? -1 : 1)
        if (next >= 0 && next < script.length) seek(next)
      }}>
      <button aria-label="Previous step" aria-disabled={!step} title="Previous step (←)"
        onClick={() => step > 0 && seek(step - 1)}><ChevronLeft /></button>
      <button className="play" aria-label={playing ? 'Pause' : last ? 'Replay' : 'Play'} onClick={() => {
        if (last && !playing) setStep(0)
        setPaused(playing)
        setPlaying(!playing)
      }}>
        {playing ? <Pause /> : last ? <RotateCcw /> : <Play fill="currentColor" />}
      </button>
      <button aria-label="Next step" aria-disabled={last} title="Next step (→)"
        onClick={() => !last && seek(step + 1)}><ChevronRight /></button>
    </div>
  )
  if (diagram) return <>{visual}<section className="player">{explanation}{controls}</section></>

  return (
    <div className="workspace">
      <section className="stage" aria-label="Interactive diagram">
        <div className="switcher" role="group" aria-label="Diagram view">
          {['Architecture', 'Sequence'].map(name => (
            <button key={name} aria-pressed={view === name} onClick={() => changeView(name)}>{name}</button>
          ))}
        </div>
        {visual}
        {controls}
      </section>
      <div className="inspector">
        {explanation}
        {children}
      </div>
    </div>
  )
}

export function SqlExperiment({ local, setLocal }: { local: boolean; setLocal: (value: boolean) => void }) {
  const [canSelect, setCanSelect] = useState(true)

  return (
    <section className="experiment">
      <p className="kicker">Try it &middot; Simulation</p>
      <h2>Who can read the Orders table?</h2>
      <p>Alice owns #1042. Your developer account can read the demo table. Change only the deployed API’s SQL permission.</p>
      <div className="switcher" role="group" aria-label="Environment">
        {['In Azure', 'On your laptop'].map((label, index) => (
          <button key={label} aria-pressed={local === Boolean(index)} onClick={() => setLocal(Boolean(index))}>{label}</button>
        ))}
      </div>
      <label className="flex items-center justify-between gap-4">
        SELECT on Orders for the API’s managed identity
        <input type="checkbox" role="switch" checked={canSelect} onChange={event => setCanSelect(event.target.checked)} />
      </label>
      <p role="status"><strong>{local || canSelect ? 'Read allowed' : 'Read denied'}</strong> &mdash; {local
        ? 'The local API connects as you. Your SQL permissions are independent of the managed identity.'
        : canSelect ? 'The API reads #1042 and returns it through APIM. Alice sees “Shipped. Tracking updates delayed.”'
        : 'Azure SQL denies the query. Alice’s Orders.Read scope cannot grant the API permission to read the table.'}</p>
      <details>
        <summary>What does Azure SQL check?</summary>
        <p>In this simulation both identities can connect to the database. SQL checks SELECT permission for the connected identity. The Orders API remains responsible for checking which rows Alice may see.</p>
      </details>
      <details>
        <summary>Which credential does the code use?</summary>
        <p>This Node.js example chooses a credential from <code>@azure/identity</code> for the SQL connection.</p>
        <pre><code>{local ? 'const credential = new AzureCliCredential()' : 'const credential = new ManagedIdentityCredential()'}</code></pre>
      </details>
    </section>
  )
}
