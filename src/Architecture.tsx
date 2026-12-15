import { Bot, Boxes, Cloud, Database, Globe, Laptop, Server, ShieldCheck, Store, UserRound, Waypoints } from 'lucide-react'
import { connections, type Step } from './Flow'

// Keep each service in one slot across the entire walkthrough.
const services = {
  alice:   { label: 'Alice', icon: UserRound, x: 75, y: 60 },
  store:   { label: 'Storefront', icon: Store, x: 225, y: 60 },
  gateway: { label: 'APIM', icon: Waypoints, x: 375, y: 60 },
  orders:  { label: 'Orders API', icon: Server, x: 525, y: 60 },
  profile: { label: 'Profile API', icon: Server, x: 75, y: 180 },
  entra:   { label: 'Entra ID', icon: ShieldCheck, x: 225, y: 180 },
  sql:     { label: 'Azure SQL', icon: Database, x: 525, y: 180 },
  arm:     { label: 'ARM', icon: Cloud, x: 525, y: 300 },
  graph:   { label: 'Graph', icon: Globe, x: 75, y: 300 },
  agent:   { label: 'AI agent', icon: Bot, x: 225, y: 300 },
  mcp:     { label: 'MCP server', icon: Boxes, x: 375, y: 300 },
}
type Service = keyof typeof services

// The player addresses participants by their position in each chapter's script.
const participants: Service[][] = [
  ['store', 'entra'],
  ['store', 'entra', 'orders'],
  ['store', 'gateway', 'orders'],
  ['orders', 'entra', 'sql'],
  ['store', 'profile', 'entra', 'graph'],
  ['agent', 'mcp', 'entra', 'arm'],
]

const edges: [Service, Service][] = [
  ['alice', 'store'], ['store', 'entra'], ['store', 'orders'],
  ['store', 'gateway'], ['gateway', 'orders'],
  ['orders', 'entra'], ['orders', 'sql'],
  ['store', 'profile'], ['profile', 'entra'], ['profile', 'graph'],
  ['agent', 'mcp'], ['mcp', 'entra'], ['mcp', 'arm'],
]

type ArchitectureProps = { chapter: number; step: number; message: Step; local?: boolean }

export function Architecture({ chapter, step, message, local }: ArchitectureProps) {
  const visible = new Set<Service>(['alice', ...participants.slice(0, chapter + 1).flat()])
  const focus = participants[chapter]
  const [source, target] = connections[message[2]]
  const from = focus[source]
  const to = focus[target]
  const start = services[from]
  const end = services[to]
  const angle = Math.atan2(end.y - start.y, end.x - start.x) * 180 / Math.PI
  const route = `M${start.x} ${start.y} L${end.x} ${end.y}`
  const label = (id: Service) => local && id === 'orders' ? 'Local API' : services[id].label

  return (
    <figure className="architecture">
      <div className="map" role="img" aria-label={`Architecture: ${Array.from(visible, label).join(', ')}. ${label(from)} to ${label(to)}: ${message[0]}.`}>
        <svg viewBox="0 0 600 360" className="wires" aria-hidden="true">
          {edges.map(([a, b]) => {
            if (!visible.has(a) || !visible.has(b)) return null
            // Once APIM is revealed, replace the logical API link with both real hops.
            if (a === 'store' && b === 'orders' && visible.has('gateway')) return null
            if (a === 'orders' && !visible.has('sql')) return null
            const left = services[a]
            const right = services[b]
            return <line key={`${a}-${b}`} x1={left.x} y1={left.y} x2={right.x} y2={right.y}
              stroke="currentColor" strokeWidth="2" strokeDasharray="4 5" opacity=".35" />
          })}
          <g className="map-route">
            <path d={route} stroke="currentColor" strokeWidth="3" />
            <path d="M-7 -7L2 0L-7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
              transform={`translate(${(start.x + end.x) / 2} ${(start.y + end.y) / 2}) rotate(${angle})`} />
            <circle key={`${chapter}-${step}-${local}`} className="pulse" r="6" fill="currentColor"
              stroke="white" strokeWidth="2" style={{ offsetPath: `path("${route}")` }} />
          </g>
        </svg>
        {Array.from(visible, id => {
          const node = services[id]
          const Icon = local && id === 'orders' ? Laptop : node.icon
          const state = id === to ? 'receiving' : id === from ? 'sending'
            : focus.includes(id) || (chapter === 0 && id === 'alice') ? 'related' : 'muted'
          return (
            <div key={id} data-service={id} className={`service ${state}`}
              style={{ left: `${node.x / 6}%`, top: `${node.y / 3.6}%` }}>
              <Icon aria-hidden="true" />
              <span>{label(id)}</span>
            </div>
          )
        })}
      </div>
      <figcaption>{label(from)} <span aria-hidden="true">→</span> {label(to)}</figcaption>
    </figure>
  )
}
