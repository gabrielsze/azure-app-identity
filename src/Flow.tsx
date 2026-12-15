import { Database, Laptop, Server, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'

function Shield() {
  return (
    <svg viewBox="0 0 100 110" width="72%" aria-hidden="true">
      <defs>
        <linearGradient id="glass" x2=".72" y2="1">
          <stop stopColor="#86eaff" /><stop offset=".45" stopColor="#138cff" /><stop offset="1" stopColor="#4434e8" />
        </linearGradient>
        <linearGradient id="shine" x2=".2" y2="1">
          <stop stopColor="white" stopOpacity=".8" /><stop offset="1" stopColor="#92b7ff" stopOpacity=".08" />
        </linearGradient>
        <path id="shield" d="M50 4 Q70 16 91 20 V46 Q91 84 50 104 Q9 84 9 46 V20 Q30 16 50 4Z" />
      </defs>
      <use href="#shield" fill="#1950cb" y="3" />
      <use href="#shield" fill="url(#glass)" stroke="url(#shine)" strokeWidth="2" />
      <use href="#shield" transform="translate(7 7) scale(.86)" fill="none" stroke="white" opacity=".45" />
      <path fill="url(#shine)" opacity=".45" d="M50 4V104Q9 84 9 46V20Q30 16 50 4Z" />
      <path fill="white" d="M45 55a11 11 0 1 1 10 0l4 16H41Z" />
    </svg>
  )
}

const orbits = ['M150 270L320 92', 'M320 92L150 270', 'M150 270Q320 355 490 270']

export const connections = {
  '0-1': [0, 1, 0],
  '1-0': [1, 0, 1],
  '0-2': [0, 2, 2],
  '1-2': [1, 2, 3],
  '2-1': [2, 1, 4],
  '1-3': [1, 3, 5],
  '3-1': [3, 1, 6],
} as const
export type Step = [title: string, text: string, connection: keyof typeof connections]
export type Actor = [label: string, icon: LucideIcon | 'shield']
export type Actors = [Actor, Actor] | [Actor, Actor, Actor] | [Actor, Actor, Actor, Actor]
type FlowProps = {
  step: number
  diagram: string
  local?: boolean
  actors?: Actors
  script: Step[]
  onSeek: (step: number) => void
}

export function Flow({ step, diagram, local = false, actors, script, onSeek }: FlowProps) {
  const participants: Actor[] = actors ?? [
    local ? ['Local API', Laptop] : ['Orders API', Server],
    ['Entra ID', 'shield'], ['Azure SQL', Database],
  ]
  const nodes = participants.map(([label]) => label)
  if (diagram === 'Sequence') {
    return (
      <div className="sequence" role="group" aria-label="Request sequence">
        <div className="lanes">{nodes.map(label => <b key={label}>{label}</b>)}</div>
        <div className="messages" style={{
          gridTemplateColumns: `repeat(${nodes.length * 2}, minmax(0, 1fr))`,
          backgroundSize: `${100 / nodes.length}% 100%`,
        }}>
          {script.map(([label, , connection], i) => {
            const [source, target] = connections[connection]
            return (
              <button key={i} className={`arrow ${source > target ? 'reverse' : ''}`}
                style={{ gridRow: i + 1, gridColumn: `${2 + 2 * Math.min(source, target)} / span ${2 * Math.abs(target - source)}` }}
                aria-label={`${i + 1}. ${nodes[source]} to ${nodes[target]}: ${label}`}
                aria-current={i === step ? 'step' : undefined} onClick={() => onSeek(i)}>
                <small>{nodes[source]} → {nodes[target]}</small>
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  const art = participants.map(([, Icon]) => Icon === 'shield' ? <Shield /> : <Icon />)
  const [from, active, route] = connections[script[step][2]]
  const path = orbits[route]
  return (
    <div className="flow orbit" role="img"
      aria-label={`${nodes[from]} to ${nodes[active]}`}>
      <svg className="wires" viewBox="0 0 640 400" preserveAspectRatio="none" aria-hidden="true">
        {[125, 165, 205, 245].map(r => (
          <circle key={r} cx="320" cy="215" r={r} stroke="currentColor" opacity=".16" fill="none" strokeDasharray={r === 165 ? '3 6' : undefined} />
        ))}
        <path d={orbits.join(' ')} fill="none" stroke="currentColor" opacity=".38" strokeDasharray="4 5" />
        <path d={path} fill="none" stroke="currentColor" strokeWidth="2" />
        <circle key={step} className="pulse" r="7" fill="currentColor" stroke="white" strokeWidth="2" style={{ offsetPath: `path("${path}")` }} />
      </svg>
      {nodes.map((label, index) => (
        <div key={index} className={`node node-${index} ${index === active ? 'active' : ''}`}>
          <motion.div className="tile" animate={{ y: active === index ? -5 : 0 }}>
            {art[index]}
          </motion.div>
          <span>{label}</span>
        </div>
      ))}
    </div>
  )
}
