import { BOSSES } from '../../data/characters'
import { EventBus } from '../../game/EventBus'

export interface TicketData {
  id:          string
  number:      string
  title:       string
  priority:    string
  description: string
  boss:        string
  bossId:      string
  openedBy:    string
  location:    string
}

const PRIORITY_COLOR: Record<string, string> = {
  baixa:   '#00cc66',
  normal:  '#4488ff',
  alta:    '#ff9900',
  critica: '#ff2244',
}

const PRIORITY_LABEL: Record<string, string> = {
  baixa:   'BAIXA',
  normal:  'NORMAL',
  alta:    'ALTA',
  critica: 'CRÍTICO',
}

export function TicketCard({ ticket }: { ticket: TicketData }) {
  const priorityColor = PRIORITY_COLOR[ticket.priority] ?? '#aaaaaa'
  const priorityLabel = PRIORITY_LABEL[ticket.priority] ?? ticket.priority.toUpperCase()
  const bossData      = BOSSES.find(b => b.id === ticket.bossId)

  function handleStart() {
    EventBus.emit('ticket:close', { id: ticket.id })
  }

  return (
    <div style={styles.overlay}>
      <div style={styles.card}>

        {/* Header bar */}
        <div style={{ ...styles.header, borderBottom: `2px solid ${priorityColor}` }}>
          <span style={styles.logo}>ACELERATO</span>
          <span style={{ ...styles.badge, background: priorityColor }}>
            ● {priorityLabel}
          </span>
        </div>

        {/* Ticket number + title */}
        <div style={styles.ticketNum}>{ticket.number}</div>
        <div style={styles.title}>{ticket.title}</div>

        {/* Meta */}
        <div style={styles.metaRow}>
          <MetaField label="Aberto por" value={ticket.openedBy} />
          <MetaField label="Local"      value={ticket.location} />
        </div>

        <Divider />

        {/* Description */}
        <div style={styles.description}>{ticket.description}</div>

        <Divider />

        {/* Boss preview */}
        <div style={styles.bossSection}>
          <div style={styles.bossLabel}>BOSS DA FASE</div>
          <div style={styles.bossName}>{ticket.boss}</div>
          {bossData && (
            <>
              <div style={styles.bossRole}>{bossData.role} — {bossData.department}</div>
              <div style={styles.bossQuote}>{bossData.quote}</div>
              <BossStats hp={bossData.stats.hp} atk={bossData.stats.atk} def={bossData.stats.def} />
            </>
          )}
          <div style={{ ...styles.skillBox, borderColor: priorityColor }}>
            <span style={{ color: priorityColor }}>⚡ SKILL: </span>
            {ticket.boss}: {BOSSES.find(b => b.id === ticket.bossId)?.skill.name ?? '???'}
          </div>
        </div>

        {/* CTA */}
        <button
          onClick={handleStart}
          style={{ ...styles.startBtn, borderColor: priorityColor, color: priorityColor }}
          onMouseEnter={e => {
            (e.target as HTMLElement).style.background = priorityColor
            ;(e.target as HTMLElement).style.color = '#0d0d1a'
          }}
          onMouseLeave={e => {
            (e.target as HTMLElement).style.background = 'transparent'
            ;(e.target as HTMLElement).style.color = priorityColor
          }}
        >
          ▶ INICIAR ATENDIMENTO
        </button>

        <div style={styles.hint}>Z — atacar   X — skill   C — defender   ↑ — pular</div>
      </div>
    </div>
  )
}

// ── Sub-components ─────────────────────────────────────────────────────────

function MetaField({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ flex: 1 }}>
      <div style={{ fontFamily: 'monospace', fontSize: 8, color: '#555577', marginBottom: 2 }}>
        {label.toUpperCase()}
      </div>
      <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#aaaacc' }}>{value}</div>
    </div>
  )
}

function Divider() {
  return <div style={{ height: 1, background: '#1a1a35', margin: '10px 0' }} />
}

function BossStats({ hp, atk, def }: { hp: number; atk: number; def: number }) {
  return (
    <div style={{ display: 'flex', gap: 12, margin: '6px 0 8px' }}>
      {[
        { k: 'HP',  v: hp,  color: '#00ff44' },
        { k: 'ATK', v: atk, color: '#ff6644' },
        { k: 'DEF', v: def, color: '#4488ff' },
      ].map(s => (
        <div key={s.k} style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: 'monospace', fontSize: 8, color: '#555577' }}>{s.k}</div>
          <div style={{ fontFamily: 'monospace', fontSize: 13, color: s.color, fontWeight: 'bold' }}>
            {s.v}
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Styles ─────────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position:       'absolute',
    inset:          0,
    background:     'rgba(0,0,0,0.75)',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    zIndex:         100,
    backdropFilter: 'blur(2px)',
  },
  card: {
    background:   '#0d0d1a',
    border:       '1px solid #2a2a50',
    borderRadius: 4,
    padding:      '20px 24px',
    width:        420,
    maxWidth:     '90vw',
    maxHeight:    '90vh',
    overflowY:    'auto',
    boxShadow:    '0 8px 40px rgba(0,0,0,0.7)',
  },
  header: {
    display:        'flex',
    justifyContent: 'space-between',
    alignItems:     'center',
    paddingBottom:  10,
    marginBottom:   12,
  },
  logo: {
    fontFamily:   'monospace',
    fontSize:     10,
    color:        '#4444aa',
    letterSpacing: 3,
  },
  badge: {
    fontFamily:   'monospace',
    fontSize:     9,
    color:        '#0d0d1a',
    padding:      '3px 8px',
    borderRadius: 2,
    fontWeight:   'bold',
    letterSpacing: 1,
  },
  ticketNum: {
    fontFamily:   'monospace',
    fontSize:     10,
    color:        '#555577',
    marginBottom: 4,
  },
  title: {
    fontFamily:   'monospace',
    fontSize:     14,
    color:        '#ffffff',
    fontWeight:   'bold',
    marginBottom: 12,
    lineHeight:   1.4,
  },
  metaRow: {
    display: 'flex',
    gap:     16,
  },
  description: {
    fontFamily: 'monospace',
    fontSize:   10,
    color:      '#8888aa',
    lineHeight: 1.6,
  },
  bossSection: {
    background:   '#13132a',
    border:       '1px solid #2a2a50',
    borderRadius: 3,
    padding:      '12px 14px',
    marginBottom: 14,
  },
  bossLabel: {
    fontFamily:   'monospace',
    fontSize:     8,
    color:        '#555577',
    letterSpacing: 2,
    marginBottom: 4,
  },
  bossName: {
    fontFamily:   'monospace',
    fontSize:     15,
    color:        '#ff6644',
    fontWeight:   'bold',
    marginBottom: 2,
  },
  bossRole: {
    fontFamily:   'monospace',
    fontSize:     9,
    color:        '#888899',
    marginBottom: 6,
  },
  bossQuote: {
    fontFamily:   'monospace',
    fontSize:     9,
    color:        '#ccbbaa',
    fontStyle:    'italic',
    marginBottom: 6,
    lineHeight:   1.5,
  },
  skillBox: {
    fontFamily:   'monospace',
    fontSize:     9,
    color:        '#888899',
    border:       '1px solid',
    borderRadius: 2,
    padding:      '4px 8px',
    marginTop:    4,
  },
  startBtn: {
    display:       'block',
    width:         '100%',
    padding:       '12px',
    fontFamily:    'monospace',
    fontSize:      12,
    letterSpacing: 3,
    background:    'transparent',
    border:        '1px solid',
    cursor:        'pointer',
    transition:    'all 0.15s',
    marginBottom:  10,
  },
  hint: {
    fontFamily:   'monospace',
    fontSize:     8,
    color:        '#333355',
    textAlign:    'center',
    letterSpacing: 1,
  },
}
