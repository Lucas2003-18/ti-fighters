import mitt from 'mitt'

type GameEvents = {
  'game:ready': void
  'game:start': { characterId: string }
  'game:pause': void
  'game:resume': void
  'game:over': { win: boolean; floor: number; character: string }
  'player:char': { id: string; color: string; name: string; fullName: string }
  'player:hp':   { current: number; max: number }
  'player:sp':   { current: number; max: number }
  'player:level': { level: number; xp: number; xpNeeded: number }
  'ticket:show': {
    id:          string
    number:      string
    title:       string
    priority:    string
    description: string
    boss:        string   // display name
    bossId:      string   // id for BOSSES lookup
    openedBy:    string
    location:    string
  }
  'ticket:close': { id: string }
  'boss:spawn': { name: string; hp: number }
  'boss:hp':    { current: number; max: number }
  'boss:skill': { name: string; effect: string; duration: number }
  'scene:change': { scene: string }
  'admin:open': void
  'ui:show-assistance': { category: any; description: string }
  'ui:close-assistance': void
  'current-scene-ready': any
  'admin:ticket-create': any
  'mission:hub-interact': { characterId: string }
  'assistance:request': any
  'mission:complete': {
    title: string
    xp: number
    characterId: string
    helperId?: string
    nextStage?: string
  }
  'ui:return-to-hub': void
  'player:passive-analyze': void
  'wave:start': { current: number; total: number }
}

export const EventBus = mitt<GameEvents>()
