import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, Moon, Sun } from 'lucide-react'
import { chapters, type Lesson } from './chapters'
import { Architecture } from './Architecture'
import { Player, SqlExperiment, localSteps, steps } from './Walkthrough'

const repo = 'https://github.com/gabrielsze/azure-app-identity'
const notes = `${repo}/blob/main/notes.md`
const exampleClaims = [
  { iss: 'demo-tenant', aud: 'storefront-client', oid: 'alice', name: 'Alice' },
  { iss: 'demo-tenant', aud: 'orders-api', oid: 'alice', azp: 'storefront-client', scp: 'Orders.Read' },
]

function ChapterPage({ index, expanded }: { index: number; expanded: boolean }) {
  const { title, story, bridge, lesson: overview, id } = chapters[index]
  const lesson = expanded ? overview?.underTheHood : overview
  const [laptop, setLaptop] = useState(false)
  const local = !lesson && laptop
  const previous = chapters[index - 1]
  const next = chapters[index + 1]
  const headline = lesson?.headline ?? ['One order.', 'Two identities.']
  return (
    <article className="lesson">
      <select className="chapter-picker" aria-label="Go to chapter" value={id}
        onChange={event => { location.hash = event.target.value }}>
        {chapters.map((chapter, i) => (
          <option key={chapter.id} value={chapter.id}>{i + 1} of {chapters.length} · {chapter.title}</option>
        ))}
      </select>
      <ol className="path" aria-label="Chapter path">
        {chapters.map((chapter, i) => (
          <li key={chapter.id} className={i < index ? 'earlier' : undefined}>
            <a href={`#${chapter.id}`} aria-label={`${i + 1}. ${chapter.pathLabel}: ${chapter.title}`} title={chapter.title}
              aria-current={i === index ? 'page' : undefined}>
              <span>{i + 1}</span><b>{chapter.pathLabel}</b>
            </a>
          </li>
        ))}
      </ol>
      <div className="story">
        <div>
          <p className="kicker" id="chapter-title">Chapter {index + 1} of {chapters.length} &nbsp; / &nbsp; {title}</p>
          <h1 tabIndex={-1} aria-describedby="chapter-title">{headline[0]} <em>{headline[1]}</em></h1>
        </div>
        <div className="context">
          <p>{expanded ? 'A closer look at steps 1 and 2: this is how the storefront obtained the Orders.Read token for #1042, not a second request.' : story}</p>
          {overview?.underTheHood && (
            <a className="link mt-2" href={expanded ? '#tokens' : '#oauth-pkce'} aria-expanded={expanded} aria-controls="token-exchange">
              {expanded ? 'Back to token overview' : 'Under the hood: OAuth & PKCE'}
              <ChevronDown size={16} className={expanded ? 'rotate-180' : ''} />
            </a>
          )}
        </div>
      </div>
      <Player chapter={index} expanded={expanded} actors={lesson?.actors} local={local} script={lesson?.script ?? (local ? localSteps : steps)}>
        {overview ? <div key={id}>
          <div hidden={expanded}><Experiment lesson={overview} claims={id === 'tokens'} /></div>
          {overview.underTheHood && <div id="token-exchange" hidden={!expanded}>
            <Experiment lesson={overview.underTheHood} />
          </div>}
        </div> : <SqlExperiment local={local} setLocal={setLaptop} />}
      </Player>
      <div className="chapter-links">
        <a className="link" rel={previous ? 'prev' : undefined} href={previous ? `#${previous.id}` : '#chapters'}>
          <ArrowLeft size={16} />{previous?.title ?? 'All chapters'}
        </a>
        <p>{bridge}</p>
        <a className="primary" rel={next ? 'next' : undefined} href={next ? `#${next.id}` : '#chapters'}>
          {next ? `Next: ${next.title}` : 'Review chapters'}<ArrowRight size={16} />
        </a>
      </div>
    </article>
  )
}

function Experiment({ lesson, claims = false }: { lesson: Lesson; claims?: boolean }) {
  const [choice, setChoice] = useState(0)
  const questionId = claims ? 'token-question' : 'question'
  return (
    <section className="experiment">
      <p className="kicker">Try it &middot; Simulation</p>
      <h2 id={questionId}>{lesson.question}</h2>
      <div className="switcher" role="group" aria-labelledby={questionId}>
        {lesson.options.map(([label], i) => (
          <button key={label} aria-pressed={choice === i} onClick={() => setChoice(i)}>{label}</button>
        ))}
      </div>
      {claims && <dl className="claims" aria-label="Fictional claims">
        {Object.entries(exampleClaims[choice]).map(([claim, value]) => (
          <div key={claim}><dt>{claim}</dt><dd>{value}</dd></div>
        ))}
      </dl>}
      <p role="status"><strong>{lesson.options[choice][1]}</strong> &mdash; {lesson.options[choice][2]}</p>
      <details>
        <summary>What to remember</summary>
        <p>{lesson.takeaway}</p>
      </details>
    </section>
  )
}

function Home() {
  return (
    <>
      <article className="lead">
        <p className="kicker">Microsoft Entra ID</p>
        <h1 tabIndex={-1}>Identity, <em>explained.</em></h1>
        <p className="subtitle">Follow order #1042 from Alice’s first sign-in to the AI assistant helping the store investigate a tracking delay.</p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          <a className="primary" href="#fundamentals">Start walkthrough <ArrowRight size={17} /></a>
          <a className="link" href="#chapters">All chapters <ChevronDown size={16} /></a>
        </div>
        {chapters[0].lesson && (
          <div className="visual"><Architecture chapter={0} step={0} message={chapters[0].lesson.script[0]} /></div>
        )}
      </article>
      <section id="chapters" tabIndex={-1}>
        <h2 tabIndex={-1}>One storefront, six chapters</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {chapters.map(({ id, icon: Icon, title, text }, i) => (
            <a key={id} className="chapter" href={`#${id}`}>
              <div className="flex justify-between items-center">
                <Icon size={28} strokeWidth={1.65} />
                <span className="kicker">0{i + 1}</span>
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="link mt-auto pt-6">
                Walkthrough <ArrowRight size={16} />
              </span>
            </a>
          ))}
        </div>
      </section>
    </>
  )
}

export function App() {
  const [hash, setHash] = useState(location.hash)
  const initialLoad = useRef(true)
  const expanded = hash === '#oauth-pkce'
  const index = chapters.findIndex(chapter => (expanded ? '#tokens' : hash) === `#${chapter.id}`)
  const chapter = chapters[index]
  const topic = expanded ? 'OAuth & PKCE' : chapter?.title
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('identity-lab-theme') === 'dark'
    } catch {
      return false
    }
  })

  useLayoutEffect(() => {
    const navigate = () => setHash(location.hash)
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useLayoutEffect(() => {
    document.title = topic ? `${topic} — Identity Lab` : 'Identity Lab — Microsoft Entra ID'
    const target = document.getElementById(hash === '#chapters' ? 'chapters' : 'top')
    if (!initialLoad.current || hash === '#chapters') {
      target?.querySelector<HTMLElement>('h1, h2')?.focus({ preventScroll: true })
    }
    initialLoad.current = false
    target?.scrollIntoView()
  }, [hash, topic])

  function toggleTheme() {
    setDark(!dark)
    try {
      localStorage.setItem('identity-lab-theme', dark ? 'light' : 'dark')
    } catch {
      // The toggle still works without persistent storage.
    }
  }

  return (
    <div className={`Air site ${dark ? 'night' : ''}`}>
      <button className="skip" onClick={() => {
        const target = document.querySelector<HTMLElement>(chapter ? '.stage [aria-pressed=true]' : '#chapters h2')
        target?.focus({ preventScroll: true })
        target?.scrollIntoView({ block: 'start' })
      }}>
        {chapter ? 'Skip to walkthrough' : 'Skip to chapters'}
      </button>
      <header>
        <nav className="flex items-center" aria-label="Main">
          <a href="#top" className="flex items-center gap-2 mr-auto">
            <img src={`${import.meta.env.BASE_URL}mark.svg`} width="30" height="30" alt="" />
            Identity Lab
          </a>
          <a href="#chapters">Chapters</a>
          <a className="hidden sm:block" href="#fundamentals">Start here</a>
          <a className="hidden sm:flex items-center" href={repo}>GitHub <ArrowUpRight size={14} /></a>
          <button aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`} onClick={toggleTheme}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </nav>
      </header>
      <main id="top">{chapter ? <ChapterPage index={index} expanded={expanded} /> : <Home />}</main>
      <footer className="flex flex-wrap justify-between gap-3">
        <span>Identity Lab &middot; An independent learning project</span>
        <a className="link" href={chapter ? `${notes}#${expanded ? '7-what-is-pkce' : chapter.anchor}` : notes}>
          {topic ? `${topic} notes` : 'Full study guide'} <ArrowUpRight size={15} />
        </a>
      </footer>
    </div>
  )
}
