import React, { useState } from 'react'
import { TICKETS, type Ticket } from '../../data/tickets'
import { ticketService, type DynamicTicket } from '../../data/ticketService'

interface Props {
  characterId: string
  onClose:     () => void
}

const PRIORITY_COLOR: Record<string, string> = {
  critica: '#ff4444',
  alta:    '#ffaa00',
  normal:  '#4488ff',
  baixa:   '#44cc88',
}

const PRIORITY_LABEL: Record<string, string> = {
  critica: 'CRÍTICA',
  alta:    'ALTA',
  normal:  'NORMAL',
  baixa:   'BAIXA',
}

export const MissionBoardOverlay: React.FC<Props> = ({ characterId, onClose }) => {
  const [tab, setTab] = useState<'campaign' | 'dynamic'>('campaign')

  // ── Campaign missions: launch GameScene with ticketIndex ─────────────────
  const handleStartCampaign = (ticketIndex: number) => {
    onClose()
    const game = (window as any).game as any
    if (!game) return
    game.scene.stop('MissionHubScene')
    game.scene.start('GameScene', { characterId, ticketIndex })
  }

  // ── Dynamic missions: launch BossScene as before ──────────────────────────
  const handleStartDynamic = (dt: DynamicTicket) => {
    const gameTicket = ticketService.convertToGameStage(dt)
    onClose()
    const game = (window as any).game as any
    if (!game) return
    game.scene.stop('MissionHubScene')
    game.scene.start('BossScene', {
      ticketId:    gameTicket.number,
      playerCharId: characterId,
      bossId:      gameTicket.boss.bossId,
      isDynamic:   true,
      ticketData:  gameTicket,
    })
  }

  const dynamicTickets = ticketService.getDynamic()

  return (
    <div style={{
      position:        'fixed',
      inset:           0,
      backgroundColor: 'rgba(5, 5, 20, 0.92)',
      display:         'flex',
      alignItems:      'center',
      justifyContent:  'center',
      zIndex:          2000,
      backdropFilter:  'blur(6px)',
      fontFamily:      'monospace',
    }}>
      <div style={{
        width:           '82%',
        maxWidth:        '920px',
        height:          '82vh',
        backgroundColor: '#0d0d1a',
        border:          '1px solid #00e5a0',
        boxShadow:       '0 0 30px rgba(0,229,160,0.15)',
        display:         'flex',
        flexDirection:   'column',
        overflow:        'hidden',
      }}>

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div style={{
          padding:         '18px 20px',
          borderBottom:    '1px solid #1a1a35',
          display:         'flex',
          justifyContent:  'space-between',
          alignItems:      'center',
          backgroundColor: '#0a0a18',
        }}>
          <div>
            <div style={{ color: '#00e5a0', fontSize: '16px', letterSpacing: '3px', fontWeight: 'bold' }}>
              MURAL DE CHAMADOS
            </div>
            <div style={{ color: '#333355', fontSize: '9px', marginTop: 4, letterSpacing: 1 }}>
              LOGADO COMO: {characterId.toUpperCase()} — ACELERATO v2
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent', border: '1px solid #333355',
              color: '#444466', padding: '7px 14px', cursor: 'pointer',
              fontSize: '9px', letterSpacing: 2,
            }}
            onMouseOver={e => (e.currentTarget.style.color = '#ff4444')}
            onMouseOut={e  => (e.currentTarget.style.color = '#444466')}
          >
            FECHAR [ESC]
          </button>
        </div>

        {/* ── Tabs ─────────────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', borderBottom: '1px solid #1a1a35', backgroundColor: '#080818' }}>
          <TabButton
            label={`CAMPANHA (${TICKETS.length})`}
            active={tab === 'campaign'}
            color="#00e5a0"
            onClick={() => setTab('campaign')}
          />
          <TabButton
            label={`CHAMADOS DINÂMICOS (${dynamicTickets.length})`}
            active={tab === 'dynamic'}
            color="#ffd600"
            onClick={() => setTab('dynamic')}
          />
        </div>

        {/* ── Content ──────────────────────────────────────────────────────── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>

          {tab === 'campaign' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ color: '#222240', fontSize: '8px', letterSpacing: 2, marginBottom: 4 }}>
                MISSÕES DA CAMPANHA PRINCIPAL — CADA UMA INICIA UMA FASE COMPLETA
              </div>
              {TICKETS.map((ticket, idx) => (
                <CampaignRow
                  key={ticket.id}
                  ticket={ticket}
                  index={idx}
                  onStart={handleStartCampaign}
                />
              ))}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ color: '#222240', fontSize: '8px', letterSpacing: 2, marginBottom: 4 }}>
                CHAMADOS ABERTOS NO ACELERATO — INICIAM BATALHA DIRETA COM BOSS
              </div>
              {dynamicTickets.length === 0 ? (
                <div style={{ color: '#333355', textAlign: 'center', padding: '40px 0', fontSize: '10px' }}>
                  Nenhum chamado dinâmico aberto.
                </div>
              ) : dynamicTickets.map(dt => (
                <DynamicRow key={dt.id} ticket={dt} onStart={handleStartDynamic} />
              ))}
            </div>
          )}

        </div>

        {/* ── Footer ───────────────────────────────────────────────────────── */}
        <div style={{
          padding: '10px 20px', borderTop: '1px solid #1a1a35',
          display: 'flex', justifyContent: 'space-between',
          fontSize: '8px', color: '#222240',
        }}>
          <span>CAMPANHA: {TICKETS.length} tickets &nbsp;·&nbsp; DINÂMICOS: {dynamicTickets.length} abertos</span>
          <span>↑ ↓ — profundidade &nbsp;·&nbsp; Z — atacar &nbsp;·&nbsp; X — skill &nbsp;·&nbsp; C — defender</span>
        </div>
      </div>
    </div>
  )
}

// ── Row components ────────────────────────────────────────────────────────

function CampaignRow({ ticket, index, onStart }: {
  ticket: Ticket; index: number; onStart: (i: number) => void
}) {
  const color = PRIORITY_COLOR[ticket.priority] ?? '#888'
  const isTutorial = ticket.id === 'tutorial'

  return (
    <div
      onClick={() => onStart(index)}
      style={{
        backgroundColor: '#111125',
        border:          `1px solid #1a1a35`,
        borderLeft:      `4px solid ${color}`,
        padding:         '13px 16px',
        display:         'flex',
        justifyContent:  'space-between',
        alignItems:      'center',
        cursor:          'pointer',
        transition:      'background 0.1s',
      }}
      onMouseOver={e => (e.currentTarget.style.backgroundColor = '#181832')}
      onMouseOut={e  => (e.currentTarget.style.backgroundColor = '#111125')}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: '#333366', fontSize: '9px' }}>#{ticket.number}</span>
          {isTutorial && (
            <span style={{ color: '#00e5a0', fontSize: '8px', border: '1px solid #00e5a0', padding: '1px 5px' }}>
              TUTORIAL
            </span>
          )}
        </div>
        <span style={{ color: '#ffffff', fontSize: '13px', fontWeight: 'bold' }}>
          {ticket.title}
        </span>
        <div style={{ display: 'flex', gap: 14, marginTop: 1 }}>
          <span style={{ color: '#333355', fontSize: '9px' }}>{ticket.location}</span>
          <span style={{ color: '#444466', fontSize: '9px' }}>BOSS: {ticket.boss.name}</span>
        </div>
      </div>
      <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 4, minWidth: 80 }}>
        <span style={{ color, fontSize: '9px', fontWeight: 'bold', letterSpacing: 1 }}>
          {PRIORITY_LABEL[ticket.priority] ?? ticket.priority.toUpperCase()}
        </span>
        <span style={{ color: ticket.environment === 'asp' ? '#2d8a4e' :
                               ticket.environment === 'flex' ? '#ffd600' :
                               ticket.environment === 'enxuto' ? '#1a5ca8' :
                               ticket.environment === 'datacenter' ? '#00e5a0' : '#888aaa',
                        fontSize: '8px' }}>
          {ticket.environment.toUpperCase()}
        </span>
        <span style={{ color: '#00e5a0', fontSize: '9px' }}>JOGAR ▶</span>
      </div>
    </div>
  )
}

function DynamicRow({ ticket, onStart }: {
  ticket: DynamicTicket; onStart: (t: DynamicTicket) => void
}) {
  const color = PRIORITY_COLOR[ticket.priority] ?? '#888'

  return (
    <div
      onClick={() => onStart(ticket)}
      style={{
        backgroundColor: '#111125',
        border:          '1px solid #1a1a35',
        borderLeft:      `4px solid ${color}`,
        padding:         '12px 16px',
        display:         'flex',
        justifyContent:  'space-between',
        alignItems:      'center',
        cursor:          'pointer',
      }}
      onMouseOver={e => (e.currentTarget.style.backgroundColor = '#181832')}
      onMouseOut={e  => (e.currentTarget.style.backgroundColor = '#111125')}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <span style={{ color: '#4488ff', fontSize: '9px' }}>#{ticket.realId}</span>
        <span style={{ color: '#ffffff', fontSize: '13px', fontWeight: 'bold' }}>{ticket.title}</span>
        <span style={{ color: '#333355', fontSize: '9px' }}>{ticket.location}</span>
      </div>
      <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ color, fontSize: '9px', fontWeight: 'bold', letterSpacing: 1 }}>
          {PRIORITY_LABEL[ticket.priority] ?? ticket.priority.toUpperCase()}
        </span>
        <span style={{ color: '#aaaacc', fontSize: '9px' }}>BOSS FIGHT ▶</span>
      </div>
    </div>
  )
}

function TabButton({ label, active, color, onClick }: {
  label: string; active: boolean; color: string; onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      style={{
        padding:         '12px 18px',
        background:      'transparent',
        border:          'none',
        borderBottom:    active ? `2px solid ${color}` : '2px solid transparent',
        color:           active ? color : '#333355',
        cursor:          'pointer',
        fontSize:        '10px',
        fontFamily:      'monospace',
        letterSpacing:   1,
        fontWeight:      active ? 'bold' : 'normal',
        transition:      'color 0.15s',
      }}
    >
      {label}
    </button>
  )
}
