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
  ['Request a token', 'The store runs its tracking monitor on Azure Container Apps. It uses its managed identity to request a token for Azure Resource Manager.', '0-1'],
  ['Receive the token', 'Entra ID issues a token for the monitor itself. It needs neither Alice’s token nor a client secret stored in the app.', '1-0'],
  ['Check the tracking resources', 'Resource Manager checks the monitor’s role on the tracking resource group. Reader lets it inspect the deployment, not Alice’s order.', '0-2'],
]
export const localSteps: Step[] = [
  ['Request a token', 'On your laptop, the app uses your signed-in Azure CLI account to request a token for Azure Resource Manager.', '0-1'],
  ['Receive the token', 'The CLI returns a token representing you, the developer. The container app’s managed identity is not involved.', '1-0'],
  ['Check the tracking resources', 'Resource Manager checks your permissions on the tracking resource group. Your local read can succeed even if the deployed monitor has no access.', '0-2'],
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
            <h1>One app.<br className="break" /> <em>No secrets.</em></h1>
            <p className="subtitle">How does an app in Azure prove who it is without storing a password?</p>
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
    <div aria-live="polite" className="explanation">
      <h2><span>0{step + 1} / 0{script.length}</span>{title}</h2>
      <p>{text}</p>
    </div>
  )
  const controls = (
    <div className="controls flex items-center gap-2">
      <button aria-label="Previous step" disabled={!step} onClick={() => seek(step - 1)}><ChevronLeft /></button>
      <button className="play" aria-label={playing ? 'Pause' : last ? 'Replay' : 'Play'} onClick={() => {
        if (last && !playing) setStep(0)
        setPaused(playing)
        setPlaying(!playing)
      }}>
        {playing ? <Pause /> : last ? <RotateCcw /> : <Play fill="currentColor" />}
      </button>
      <button aria-label="Next step" disabled={last} onClick={() => seek(step + 1)}><ChevronRight /></button>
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

export function MonitorExperiment({ local, setLocal }: { local: boolean; setLocal: (value: boolean) => void }) {
  const [reader, setReader] = useState(false)

  return (
        <section className="experiment">
          <p className="kicker">Try it &middot; Simulation</p>
          <h2>Whose permissions count?</h2>
          <p>Your developer account has Reader on the tracking resource group. Does the deployed monitor?</p>
          <div className="switcher" role="group" aria-label="Environment">
            {['In Azure', 'On your laptop'].map((label, index) => (
              <button key={label} aria-pressed={local === Boolean(index)} onClick={() => setLocal(Boolean(index))}>{label}</button>
            ))}
          </div>
          <label className="flex items-center justify-between gap-4">
            Reader for the app’s managed identity
            <input type="checkbox" role="switch" checked={reader} onChange={event => setReader(event.target.checked)} />
          </label>
          <p role="status"><strong>{local || reader ? 'Read allowed' : 'Read denied'}</strong> &mdash; {local
            ? 'The local app uses your developer account, which has Reader.'
            : reader ? 'The managed identity now has Reader on this resource group.'
            : 'The token is valid, but the managed identity has no read permission.'}</p>
          <details>
            <summary>What happens behind the scenes?</summary>
            <p>In Azure, the Container Apps identity service obtains a token from Entra ID for the app’s system-assigned identity. The app gets a token, not the underlying credentials. On your laptop, this example explicitly uses the signed-in Azure CLI account instead.</p>
          </details>
          <details>
            <summary>Which credential does the code use?</summary>
            <p>In a Node.js app using <code>@azure/identity</code>, choose the credential for the environment. Pass it to the Azure client that reads the resource group.</p>
            <pre><code>{local ? 'const credential = new AzureCliCredential()' : 'const credential = new ManagedIdentityCredential()'}</code></pre>
          </details>
        </section>
  )
}
