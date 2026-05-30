import { useEffect, useRef, useState } from 'react'
import { createGame } from './game/PhaserGame'
import { EventBus } from './game/EventBus'
import { TicketCard, type TicketData } from './ui/components/TicketCard'
import { AssistanceOverlay } from './ui/components/AssistanceOverlay'
import { MissionCompleteOverlay } from './ui/components/MissionCompleteOverlay'
import { MissionBoardOverlay } from './ui/screens/MissionBoardOverlay'
import { assistanceSystem } from './game/systems/AssistanceSystem'
import type Phaser from 'phaser'

interface HudState {
  playerHp:    number
  playerMaxHp: number
  playerSp:    number
  playerMaxSp: number
  bossHp:      number
  bossMaxHp:   number
  currentScene: string
  charId:      string
  charColor:   string
  charName:    string
  charFullName: string
}

interface WaveState {
  current: number
  total:   number
}

export default function App() {
  const gameRef = useRef<Phaser.Game | null>(null)

  const [hud, setHud] = useState<HudState>({
    playerHp: 100, playerMaxHp: 100,
    playerSp: 100, playerMaxSp: 100,
    bossHp: 0,    bossMaxHp: 0,
    currentScene: '',
    charId:       '',
    charColor:    '#00e5a0',
    charName:     '',
    charFullName: '',
  })
  const [wave, setWave]     = useState<WaveState | null>(null)
  const [gameOver, setGameOver] = useState<{
    show: boolean; win: boolean; floor: number; character: string
  } | null>(null)
  const [ticket,      setTicket]      = useState<TicketData | null>(null)
  const [missionBoard, setMissionBoard] = useState<{ characterId: string } | null>(null)
  const [assistance,  setAssistance]  = useState<{ category: any; description: string } | null>(null)

  useEffect(() => {
    if (gameRef.current) return
    const g = createGame('game-container')
    gameRef.current = g
    ;(window as any).game = g

    EventBus.on('player:char', ({ id, color, name, fullName }) => {
      setHud(h => ({ ...h, charId: id, charColor: color, charName: name, charFullName: fullName }))
    })
    EventBus.on('player:hp', ({ current, max }) => {
      setHud(h => ({ ...h, playerHp: current, playerMaxHp: max }))
    })
    EventBus.on('player:sp', ({ current, max }) => {
      setHud(h => ({ ...h, playerSp: current, playerMaxSp: max }))
    })
    EventBus.on('boss:hp', ({ current, max }) => {
      setHud(h => ({ ...h, bossHp: current, bossMaxHp: max }))
    })
    EventBus.on('scene:change', ({ scene }) => {
      setHud(h => ({ ...h, currentScene: scene }))
      if (scene !== 'BossScene') setHud(h => ({ ...h, bossHp: 0, bossMaxHp: 0 }))
      if (scene !== 'GameScene') setWave(null)
    })
    EventBus.on('wave:start', ({ current, total }) => setWave({ current, total }))
    EventBus.on('ticket:show',  data => setTicket(data))
    EventBus.on('ticket:close', ()   => setTicket(null))
    EventBus.on('game:over', ({ win, floor, character }) => {
      setGameOver({ show: true, win, floor, character })
    })
    EventBus.on('ui:show-assistance', data  => setAssistance(data))
    EventBus.on('ui:close-assistance', ()   => setAssistance(null))
    EventBus.on('ui:return-to-hub', () => {
      setGameOver(null)
      const g = gameRef.current
      if (g) {
        g.scene.stop('BossScene')
        g.scene.stop('GameScene')
        // Using function access to get the latest hud state internally without hook dependencies cycle:
        setHud(h => {
          g.scene.start('MissionHubScene', { characterId: h.charId || 'lucas' })
          return h
        })
      }
    })
    EventBus.on('mission:hub-interact', (data: { characterId: string }) => {
      setMissionBoard(data)
    })

    return () => {
      gameRef.current?.destroy(true)
      gameRef.current = null
      EventBus.off('mission:hub-interact')
    }
  }, [])

  const isInGame = hud.currentScene === 'GameScene' || hud.currentScene === 'BossScene'
  const isBoss   = hud.currentScene === 'BossScene'

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', background: '#0d0d1a' }}>

      {/* ── Phaser canvas ─────────────────────────────────────────────────── */}
      <div id="game-container" style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }} />

      {/* ══════════════════════════════════════════════════════════════════
          HUD — fixed panel at top of screen, outside game area
          Background matches the dark bar drawn by GameScene inside Phaser,
          so the two merge visually into one seamless strip.
      ══════════════════════════════════════════════════════════════════ */}
      {isInGame && (
        <div style={{
          position:       'absolute',
          top:            0, left: 0, right: 0,
          height:         54,
          background:     'rgba(8, 8, 24, 0.95)',
          borderBottom:   '1px solid #12122a',
          display:        'flex',
          alignItems:     'center',
          padding:        '0 18px',
          gap:            28,
          pointerEvents:  'none',
          zIndex:         200,
        }}>

          {/* Player info — left */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 220 }}>
            {hud.charName && (
              <div style={{
                fontFamily: 'monospace', fontSize: 8, letterSpacing: 2,
                color: hud.charColor,
              }}>
                {hud.charName}
                <span style={{ color: '#333355', marginLeft: 8 }}>
                  {hud.charFullName}
                </span>
              </div>
            )}
            <HudBar label="HP" current={hud.playerHp} max={hud.playerMaxHp} color={hud.charColor} />
            <HudBar label="SP" current={hud.playerSp} max={hud.playerMaxSp} color="#7b61ff" />
          </div>

          {/* Center — wave dots ● ● ○  or BOSS label */}
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            {isBoss ? (
              <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#ff6644', letterSpacing: 3 }}>
                ★ BOSS ★
              </span>
            ) : wave ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                <span style={{ fontFamily: 'monospace', fontSize: 7, color: '#2a2a4a', letterSpacing: 2 }}>
                  CHAMADO {wave.current} / {wave.total}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {Array.from({ length: wave.total }, (_, i) => {
                    const done = i < wave.current
                    return (
                      <div key={i} style={{
                        width:        12,
                        height:       12,
                        borderRadius: '50%',
                        background:   done ? hud.charColor : 'transparent',
                        border:       `2px solid ${done ? hud.charColor : '#2a2a4a'}`,
                        boxShadow:    done ? `0 0 8px ${hud.charColor}99` : 'none',
                        transition:   'all 0.3s',
                      }} />
                    )
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {/* Boss HP bar — right side, only visible on wave 3 / BossScene */}
          <div style={{ minWidth: 190, display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'flex-end' }}>
            {hud.bossMaxHp > 0 ? (
              <>
                <span style={{ fontFamily: 'monospace', fontSize: 7, color: '#ff4444', letterSpacing: 2 }}>
                  BOSS HP
                </span>
                <div style={{
                  width: 190, height: 8, background: '#12121e',
                  border: '1px solid #ff2244', borderRadius: 1, overflow: 'hidden',
                }}>
                  <div style={{
                    width:      `${Math.max(0, Math.round((hud.bossHp / hud.bossMaxHp) * 100))}%`,
                    height:     '100%',
                    background: 'linear-gradient(90deg, #cc1122, #ff3344)',
                    transition: 'width 0.25s',
                    boxShadow:  '2px 0 8px #ff2244',
                  }} />
                </div>
                <span style={{ fontFamily: 'monospace', fontSize: 7, color: '#442233' }}>
                  {hud.bossHp} / {hud.bossMaxHp}
                </span>
              </>
            ) : (
              // Placeholder keeps layout stable when no boss is visible
              <div style={{ width: 190, height: 30 }} />
            )}
          </div>

        </div>
      )}

      {/* ── Controls reminder ─────────────────────────────────────────────── */}
      {isInGame && (
        <div style={{
          position: 'absolute', bottom: 8, right: 14,
          fontFamily: 'monospace', fontSize: 8, color: '#22223a',
          pointerEvents: 'none', textAlign: 'right', lineHeight: 1.9,
        }}>
          ← → — mover {'  '} ↑ ↓ — profundidade
          <br />
          Z — atacar {'  '} X — skill {'  '} C — defender
        </div>
      )}

      {/* ── Ticket card overlay ───────────────────────────────────────────── */}
      {ticket && <TicketCard ticket={ticket} />}

      {/* ── Game Over / Win overlay ───────────────────────────────────────── */}
      {gameOver?.show && (
        <div style={{
          position: 'absolute', inset: 0,
          background: 'rgba(0,0,0,0.88)',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: 16,
        }}>
          <div style={{
            fontFamily: 'monospace',
            fontSize: gameOver.win ? 28 : 32,
            letterSpacing: 6,
            color: gameOver.win ? '#00e5a0' : '#ff4466',
          }}>
            {gameOver.win ? 'TICKET FECHADO!' : 'GAME OVER'}
          </div>

          <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#6666aa' }}>
            {gameOver.win
              ? `Chamado ${gameOver.floor} resolvido.`
              : `Você caiu no chamado ${gameOver.floor}.`}
          </div>

          <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
            <OverlayButton
              label="JOGAR NOVAMENTE"
              color="#00e5a0"
              onClick={() => {
                setGameOver(null)
                setWave(null)
                setHud(h => ({ ...h, bossHp: 0, bossMaxHp: 0 }))
                const g = gameRef.current
                if (g) {
                  g.scene.stop('BossScene')
                  g.scene.stop('GameScene')
                  g.scene.start('CharSelectScene')
                }
              }}
            />
            <OverlayButton
              label="MENU"
              color="#555577"
              onClick={() => {
                setGameOver(null)
                setWave(null)
                setHud(h => ({ ...h, bossHp: 0, bossMaxHp: 0 }))
                const g = gameRef.current
                if (g) {
                  g.scene.stop('BossScene')
                  g.scene.stop('GameScene')
                  g.scene.start('MenuScene')
                }
              }}
            />
          </div>
        </div>
      )}

      {/* ── Assistance Overlay ────────────────────────────────────────────── */}
      {assistance && (
        <AssistanceOverlay
          category={assistance.category}
          description={assistance.description}
          onChoose={(id) => assistanceSystem.resolveRequest(id)}
          onCancel={()  => assistanceSystem.resolveRequest('none')}
        />
      )}

      <MissionCompleteOverlay />

      {missionBoard && (
        <MissionBoardOverlay
          characterId={missionBoard.characterId}
          onClose={() => setMissionBoard(null)}
        />
      )}
    </div>
  )
}

// ── Sub-components ─────────────────────────────────────────────────────────

function HudBar({ label, current, max, color }: {
  label: string; current: number; max: number; color: string
}) {
  const pct = Math.max(0, Math.round((current / max) * 100))
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ fontFamily: 'monospace', fontSize: 8, color: '#333355', minWidth: 16 }}>
        {label}
      </span>
      <div style={{
        width: 160, height: 7,
        background: '#0d0d22',
        border: '1px solid #1a1a35',
        borderRadius: 2,
        overflow: 'hidden',
      }}>
        <div style={{
          width: `${pct}%`, height: '100%',
          background: color,
          transition: 'width 0.15s',
          borderRadius: 1,
          boxShadow: pct < 30 ? `0 0 6px ${color}` : 'none',
        }} />
      </div>
      <span style={{ fontFamily: 'monospace', fontSize: 8, color: '#222240', minWidth: 48 }}>
        {current}/{max}
      </span>
    </div>
  )
}

function OverlayButton({ label, color, onClick }: {
  label: string; color: string; onClick: () => void
}) {
  return (
    <button onClick={onClick} style={{
      fontFamily: 'monospace', fontSize: 11, letterSpacing: 3,
      background: 'none', border: `1px solid ${color}`,
      color, padding: '10px 20px', cursor: 'pointer',
    }}>
      {label}
    </button>
  )
}
