import { useLayoutEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, Bot, ChevronDown, Cloud, Fingerprint, KeyRound, Moon, Route, ShieldCheck, Sun, Ticket } from 'lucide-react'
import { Flow } from './Flow'
import { Walkthrough } from './Walkthrough'

const repo = 'https://github.com/gabrielsze/azure-app-identity'
const notes = `${repo}/blob/main/notes.md`
const chapters = [
  { title: 'Identity fundamentals', icon: Fingerprint, text: 'How is proving who you are different from getting access?', anchor: '1-the-big-picture' },
  { title: 'Inside a token', icon: Ticket, text: 'See who issued a token and which API it belongs to.', anchor: '3-id-token-vs-access-token' },
  { title: 'OAuth & PKCE', icon: KeyRound, text: 'Follow a browser sign-in from the first redirect to a cached token.', anchor: '5-frontend--backend-authentication' },
  { title: 'Protecting APIs', icon: ShieldCheck, text: 'What does a gateway check, and what must the backend still decide?', anchor: '8-apim-and-entra-token-validation' },
  { title: 'Managed Identity', icon: Cloud, text: 'Compare a developer with a cloud app to see whose permissions count.' },
  { title: 'On-Behalf-Of', icon: Route, text: 'How can one API call another on behalf of a signed-in user?', anchor: '12-on-behalf-of-obo-flow' },
  { title: 'AI agents & MCP', icon: Bot, text: 'Trace the two tokens behind a single request to an MCP server.', anchor: '11-mcp-server-to-azure-resource-manager' },
]

function Home() {
  return (
    <>
      <article className="lead">
        <p className="kicker">Microsoft Entra ID</p>
        <h1>Identity, <em>explained.</em></h1>
        <p className="subtitle">Follow an app’s request through Azure. See who gets a token and who gets access.</p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          <a className="primary" href="#managed-identity">Start walkthrough <ArrowRight size={17} /></a>
          <a className="link" href="#chapters">All chapters <ChevronDown size={16} /></a>
        </div>
        <div className="visual"><Flow step={0} /></div>
      </article>
      <section id="chapters" tabIndex={-1}>
        <h2>Explore the chapters</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {chapters.map(({ icon: Icon, title, text, anchor }, i) => (
            <a key={title} className={`chapter ${anchor ? '' : 'featured'}`}
              href={anchor ? `${notes}#${anchor}` : '#managed-identity'}>
              <div className="flex justify-between items-center">
                <Icon size={28} strokeWidth={1.65} />
                <span className="kicker">0{i + 1}</span>
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="link mt-auto pt-6">
                {anchor ? <>Study notes <ArrowUpRight size={16} /></> : <>Walkthrough <ArrowRight size={16} /></>}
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
  const lab = hash === '#managed-identity'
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
    document.title = lab ? 'Managed Identity — Identity Lab' : 'Identity Lab — Microsoft Entra ID'
    const target = document.getElementById(hash === '#chapters' ? 'chapters' : 'top')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView()
  }, [hash, lab])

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
      <header>
        <nav className="flex items-center" aria-label="Main">
          <a href="#top" className="flex items-center gap-2 mr-auto">
            <img src={`${import.meta.env.BASE_URL}mark.svg`} width="30" height="30" alt="" />
            Identity Lab
          </a>
          <a href="#chapters">Chapters</a>
          <a className="hidden sm:block" href="#managed-identity" aria-current={lab ? 'page' : undefined}>Walkthrough</a>
          <a className="hidden sm:flex items-center" href={repo}>GitHub <ArrowUpRight size={14} /></a>
          <button aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`} onClick={toggleTheme}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </nav>
      </header>
      <main id="top" tabIndex={-1}>{lab ? <Walkthrough /> : <Home />}</main>
      <footer className="flex flex-wrap justify-between gap-3">
        <span>Identity Lab &middot; An independent learning project</span>
        <a className="link" href={lab ? `${notes}#9-managed-identity` : notes}>
          {lab ? 'Managed Identity notes' : 'Full study guide'} <ArrowUpRight size={15} />
        </a>
      </footer>
    </div>
  )
}
