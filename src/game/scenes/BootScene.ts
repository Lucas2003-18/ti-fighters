import Phaser from 'phaser'
import { CHARACTERS, BOSSES } from '../../data/characters'
import { EventBus } from '../EventBus'
import { AnimationSystem } from '../systems/AnimationSystem'

// ── Player spritesheets ────────────────────────────────────────────────────
// Actual format: 1024×168 px — 8 frames × 128×168, transparent background
// AnimationSystem uses frames 0-5; frames 6-7 are easter-egg victory poses.
import lucasSheet   from '../../assets/sprites/players/lucas-spritesheet.png'
import eltonSheet   from '../../assets/sprites/players/elton-spritesheet.png'
import robertSheet  from '../../assets/sprites/players/robert-spritesheet.png'
import miguelSheet  from '../../assets/sprites/players/miguel-spritesheet.png'
import marceloSheet from '../../assets/sprites/players/marcelo-spritesheet.png'
import carlosSheet  from '../../assets/sprites/players/carlos-spritesheet.png'
// Johnny: pending photo — placeholder generated at runtime

const PLAYER_SPRITES: Record<string, string> = {
  lucas:   lucasSheet,
  elton:   eltonSheet,
  robert:  robertSheet,
  miguel:  miguelSheet,
  marcelo: marceloSheet,
  carlos:  carlosSheet,
}

// ── Boss spritesheets — wide format ───────────────────────────────────────
// Actual format: 1024×254 px — 4 frames × 256×254
import joaoGomesSheet  from '../../assets/sprites/bosses/joao_gomes-boss.png'
import tatianeSheet    from '../../assets/sprites/bosses/tatiane-boss.png'
import antonioSheet    from '../../assets/sprites/bosses/antonio_pecorari-boss.png'
import cleytonSheet    from '../../assets/sprites/bosses/cleyton-boss.png'
import leandroSheet    from '../../assets/sprites/bosses/leandro-boss.png'
import elianeSheet     from '../../assets/sprites/bosses/eliane-boss.png'
import gersonSheet     from '../../assets/sprites/bosses/gerson-boss.png'
import rafaelSheet     from '../../assets/sprites/bosses/rafael-boss.png'
import pauloSheet      from '../../assets/sprites/bosses/paulo-boss.png'
import pedroSheet      from '../../assets/sprites/bosses/pedro_zaqueu.png'
import lucieneSheet    from '../../assets/sprites/bosses/luciene-boss.png'
import brunoSheet      from '../../assets/sprites/bosses/bruno_signorette-boss.png'
import juniorSheet     from '../../assets/sprites/bosses/junior-boss.png'
import amilcarSheet    from '../../assets/sprites/bosses/amilcar-boss.png'
import aurelioSheet    from '../../assets/sprites/bosses/aurelio-boss.png'

const BOSS_SPRITES_WIDE: Record<string, string> = {
  joao_gomes:        joaoGomesSheet,
  tatiane:           tatianeSheet,
  antonio_pecorari:  antonioSheet,
  cleyton:           cleytonSheet,
  leandro:           leandroSheet,
  eliane:            elianeSheet,
  gerson:            gersonSheet,
  rafael:            rafaelSheet,
  paulo:             pauloSheet,
  pedro_zaqueu:      pedroSheet,
  luciene:           lucieneSheet,
  bruno:             brunoSheet,
  junior_pavan:      juniorSheet,
  amilcar:           amilcarSheet,
  aurelio:           aurelioSheet,
}

// ── Boss spritesheets — small/player format ────────────────────────────────
// Actual format: 1024×168 px — 8 frames × 128×168 (same layout as players)
import alessanderSheet  from '../../assets/sprites/bosses/alessander-boss.png'
import johnnyBossSheet  from '../../assets/sprites/bosses/johnny-boss.png'

const BOSS_SPRITES_SMALL: Record<string, string> = {
  alessander: alessanderSheet,
  johnny:     johnnyBossSheet,
}

const ALL_BOSS_SPRITES = { ...BOSS_SPRITES_WIDE, ...BOSS_SPRITES_SMALL }

export class BootScene extends Phaser.Scene {
  /** Keys that failed to load during preload — will receive placeholder. */
  private failedKeys = new Set<string>()

  constructor() { super('BootScene') }

  preload() {
    // Track load failures reliably (don't rely on texture width heuristics)
    this.load.on('loaderror', (file: any) => {
      console.error('[Boot] LOAD ERROR:', file.key, '→', file.src)
      this.failedKeys.add(file.key as string)
    })

    // Players: 1024×168 — frameWidth 128, frameHeight 168
    for (const [id, url] of Object.entries(PLAYER_SPRITES)) {
      this.load.spritesheet(id, url, { frameWidth: 128, frameHeight: 168 })
    }

    // Bosses (wide): 1024×254 — frameWidth 256, frameHeight 254
    for (const [id, url] of Object.entries(BOSS_SPRITES_WIDE)) {
      this.load.spritesheet(id, url, { frameWidth: 256, frameHeight: 254 })
    }

    // Bosses (small): 1024×168 — frameWidth 128, frameHeight 168
    for (const [id, url] of Object.entries(BOSS_SPRITES_SMALL)) {
      this.load.spritesheet(id, url, { frameWidth: 128, frameHeight: 168 })
    }
  }

  create() {
    // ── Players: placeholder for missing / failed ─────────────────────────
    for (const char of CHARACTERS) {
      const hasRealSprite  = char.id in PLAYER_SPRITES
      const loadFailed     = this.failedKeys.has(char.id)
      const textureAbsent  = !this.textures.exists(char.id)

      if (!hasRealSprite || loadFailed || textureAbsent) {
        if (this.textures.exists(char.id)) this.textures.remove(char.id)
        console.warn(`[Boot] Placeholder → ${char.id} (${char.name})`)
        this.createPlaceholderSprite(char.id, char.color, char.name.slice(0, 2),
          128, 168, 6)
      }
    }

    // ── Bosses: placeholder for missing / failed ──────────────────────────
    for (const boss of BOSSES) {
      const hasRealSprite = boss.id in ALL_BOSS_SPRITES
      const loadFailed    = this.failedKeys.has(boss.id)
      const textureAbsent = !this.textures.exists(boss.id)

      if (!hasRealSprite || loadFailed || textureAbsent) {
        if (this.textures.exists(boss.id)) this.textures.remove(boss.id)
        this.createPlaceholderSprite(boss.id, boss.color, boss.name.slice(0, 2),
          256, 254, 4)
      }
    }

    // ── Enemy sprites — dark invisible silhouette placeholders ───────────
    this.createPlaceholderSprite('enemy-basic', '#222240', '·', 128, 168, 6)
    this.createPlaceholderSprite('enemy-boss',  '#1a1a30', '·', 128, 168, 4)

    // ── Tile placeholders ─────────────────────────────────────────────────
    this.createPlaceholderTile('tile-floor', '#1a1a35')
    this.createPlaceholderTile('tile-wall',  '#2a2a50')

    // ── Force NEAREST filtering on every texture — crisp pixel art ──────────
    // Must run after all spritesheet loads AND after placeholder creation,
    // so every texture source gets the same non-blurry filter.
    for (const key of this.textures.getTextureKeys()) {
      if (key === '__DEFAULT' || key === '__MISSING') continue
      try {
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST)
      } catch { /* canvas textures may not support filter — silently skip */ }
    }

    // ── Register animations ───────────────────────────────────────────────
    AnimationSystem.registerAll(this)

    const bossIds = [
      ...Object.keys(BOSS_SPRITES_WIDE),
      ...Object.keys(BOSS_SPRITES_SMALL),
      ...BOSSES.filter(b => !(b.id in ALL_BOSS_SPRITES)).map(b => b.id),
    ]
    for (const id of bossIds) AnimationSystem.registerBossFor(this, id)

    EventBus.emit('scene:change', { scene: 'BootScene' })
    this.scene.start('MenuScene')
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  /**
   * Create a canvas-based placeholder spritesheet.
   * frameW × frameH per frame, frameCount total frames side-by-side.
   */
  private createPlaceholderSprite(
    key:        string,
    color:      string,
    label:      string,
    frameW    = 128,
    frameH    = 168,
    frameCount = 6,
  ) {
    if (this.textures.exists(key)) this.textures.remove(key)

    const canvas = this.textures.createCanvas(key, frameW * frameCount, frameH)
    if (!canvas) return

    const ctx = (canvas.getSourceImage() as HTMLCanvasElement).getContext('2d')
    if (!ctx) return

    const STATE_LABELS_6 = ['IDL', 'WLK', 'ATK', 'KCK', 'HRT', 'VIC']
    const STATE_LABELS_4 = ['IDL', 'ATK', 'HRT', 'DEF']
    const ALPHAS_6       = [0.55, 0.50, 0.85, 0.80, 0.40, 1.00]
    const ALPHAS_4       = [0.60, 0.90, 0.40, 1.00]

    const stateLabels = frameCount === 4 ? STATE_LABELS_4 : STATE_LABELS_6.slice(0, frameCount)
    const alphas      = frameCount === 4 ? ALPHAS_4       : ALPHAS_6.slice(0, frameCount)

    // Fill with opaque game background so placeholder frames have no transparent
    // pixels. HTMLCanvasElement starts transparent by default; clearRect keeps
    // it that way. We must flood-fill first so WebGL doesn't composite zeros
    // against whatever is behind the canvas (which the browser shows as its
    // checkerboard "transparent" indicator).
    ctx.globalAlpha = 1
    ctx.fillStyle   = '#0d0d1a'   // must match PhaserGame.ts backgroundColor
    ctx.fillRect(0, 0, frameW * frameCount, frameH)

    const fontSize    = Math.max(10, Math.min(18, Math.floor(frameW / 7)))
    const subFontSize = Math.max(8,  Math.min(13, Math.floor(frameW / 10)))
    const centerX     = (i: number) => i * frameW + frameW / 2

    for (let i = 0; i < frameCount; i++) {
      const ox    = i * frameW
      const alpha = alphas[i] ?? 0.6

      // Background tint
      ctx.globalAlpha = 0.18 * alpha
      ctx.fillStyle   = color
      ctx.fillRect(ox + 2, 2, frameW - 4, frameH - 4)

      // Border
      ctx.globalAlpha = alpha
      ctx.strokeStyle = color
      ctx.lineWidth   = 2
      ctx.strokeRect(ox + 2, 2, frameW - 4, frameH - 4)

      // Character label
      ctx.fillStyle    = color
      ctx.font         = `bold ${fontSize}px monospace`
      ctx.textAlign    = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, centerX(i), frameH / 2 - 14)

      // State label
      ctx.font = `${subFontSize}px monospace`
      ctx.fillText(stateLabels[i] ?? '', centerX(i), frameH / 2 + 14)
    }
    ctx.globalAlpha = 1

    for (let i = 0; i < frameCount; i++) {
      canvas.add(i, 0, i * frameW, 0, frameW, frameH)
    }
    canvas.refresh()
  }

  private createPlaceholderTile(key: string, color: string) {
    if (this.textures.exists(key)) return
    const canvas = this.textures.createCanvas(key, 16, 16)
    if (!canvas) return
    const ctx = (canvas.getSourceImage() as HTMLCanvasElement).getContext('2d')
    if (!ctx) return
    ctx.fillStyle   = color
    ctx.fillRect(0, 0, 16, 16)
    ctx.strokeStyle = '#ffffff11'
    ctx.lineWidth   = 1
    ctx.strokeRect(0, 0, 16, 16)
    canvas.refresh()
  }
}
