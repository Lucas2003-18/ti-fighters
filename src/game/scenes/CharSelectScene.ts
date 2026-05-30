import Phaser from 'phaser'
import { CHARACTERS, Character } from '../../data/characters'
import { EventBus } from '../EventBus'

// Componentes de cena

export class CharSelectScene extends Phaser.Scene {
  private selected: Character | null = null
  private cards: Phaser.GameObjects.Container[] = []
  private MAX_HP: number = 100
  private MAX_ATK: number = 20
  private MAX_DEF: number = 10
  private MAX_SPD: number = 70

  constructor() {
    super('CharSelectScene')
  }

  create() {
    const { width, height } = this.scale

    // Pre-compute stat maxima across all characters for bar scaling
    this.MAX_HP  = Math.max(...CHARACTERS.map(c => c.stats.hp)) || 100
    this.MAX_ATK = Math.max(...CHARACTERS.map(c => c.stats.atk)) || 20
    this.MAX_DEF = Math.max(...CHARACTERS.map(c => c.stats.def)) || 10
    this.MAX_SPD = Math.max(...CHARACTERS.map(c => c.stats.spd)) || 70

    // Background
    this.add.rectangle(0, 0, width, height, 0x0d0d1a).setOrigin(0)

    console.log('Texturas disponíveis:', this.textures.getTextureKeys().filter(k => !k.startsWith('__')))

    // Subtle dot grid
    const gfx = this.add.graphics()
    gfx.fillStyle(0x2a2a50, 0.35)
    for (let x = 0; x < width; x += 32) {
      for (let y = 0; y < height; y += 32) {
        gfx.fillRect(x, y, 1, 1)
      }
    }

    // Header
    this.add.text(width / 2, 30, 'ESCOLHA SEU PERSONAGEM', {
      fontSize: '13px', fontFamily: 'monospace',
      color: '#ffd600', letterSpacing: 3,
    }).setOrigin(0.5)

    this.add.text(width / 2, 52, 'Equipe TI — Grupo Uni-X', {
      fontSize: '9px', fontFamily: 'monospace',
      color: '#4444aa', letterSpacing: 2,
    }).setOrigin(0.5)

    // Character grid (3 cols × 3 rows = 7 cards + 1 empty)
    const cols  = 3
    const cardW = 168
    const cardH = 188
    const gapX  = 16
    const gapY  = 12
    const startX = (width - (cols * cardW + (cols - 1) * gapX)) / 2 + cardW / 2
    const startY = 96

    CHARACTERS.forEach((char, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const x   = startX + col * (cardW + gapX)
      const y   = startY + row * (cardH + gapY)
      this.createCharCard(char, x, y, cardW, cardH)
    })

    // Confirm button (disabled until a character is selected)
    this.add.text(width / 2, height - 32, '▶  ENTRAR NA DUNGEON', {
      fontSize: '12px', fontFamily: 'monospace',
      color: '#333355', letterSpacing: 3,
    }).setOrigin(0.5).setName('confirm-btn')

    EventBus.emit('scene:change', { scene: 'CharSelectScene' })
  }

  // ── Card builder ──────────────────────────────────────────────────────────

  private createCharCard(char: Character, x: number, y: number, w: number, h: number) {
    const container = this.add.container(x, y)

    // Card background
    const bg = this.add.rectangle(0, 0, w, h, 0x13132a)
      .setStrokeStyle(1, 0x2a2a50)
      .setName('bg')
    container.add(bg)

    // Character sprite — frame 0 = idle
    const sprite = this.add.sprite(0, -52, char.id, 0)
      .setDisplaySize(48, 48)
    container.add(sprite)
    // Play idle animation if it exists
    if (this.anims.exists(`${char.id}-idle`)) {
      sprite.anims.play(`${char.id}-idle`, true)
    }

    // Codename / alias  (e.g. GLITCH)
    const codeName = this.add.text(0, -18, char.name, {
      fontSize: '11px', fontFamily: 'monospace',
      color: char.color, letterSpacing: 2,
    }).setOrigin(0.5)
    container.add(codeName)

    // Full name  (e.g. Lucas Ribeiro)
    const fullName = this.add.text(0, -4, char.fullName, {
      fontSize: '8px', fontFamily: 'monospace',
      color: '#aaaacc', letterSpacing: 1,
    }).setOrigin(0.5)
    container.add(fullName)

    // Role  (e.g. Analista de TI Pleno)
    const roleText = this.add.text(0, 9, char.role, {
      fontSize: '7px', fontFamily: 'monospace',
      color: '#555577',
    }).setOrigin(0.5)
    container.add(roleText)

    // Skill name
    const skillText = this.add.text(0, 28, `⚡ ${char.skill.name}`, {
      fontSize: '8px', fontFamily: 'monospace',
      color: '#ffd600',
      wordWrap: { width: w - 20 }, align: 'center',
    }).setOrigin(0.5)
    container.add(skillText)

    // Stat bars — HP / ATK / DEF / SPD
    const statsData = [
      { key: 'HP',  val: char.stats.hp,  max: this.MAX_HP,  color: 0x00ff44 },
      { key: 'ATK', val: char.stats.atk, max: this.MAX_ATK, color: 0xff6644 },
      { key: 'DEF', val: char.stats.def, max: this.MAX_DEF, color: 0x4488ff },
      { key: 'SPD', val: char.stats.spd, max: this.MAX_SPD, color: 0xffcc00 },
    ]

    const statStartY = 50
    const barW       = w - 56

    statsData.forEach((s, i) => {
      const sy = statStartY + i * 13

      // Label
      this.add.text(-w / 2 + 8, sy, s.key, {
        fontSize: '7px', fontFamily: 'monospace', color: '#555577',
      }).setOrigin(0, 0.5)

      // Bar background
      const barBg = this.add.rectangle(
        -w / 2 + 36 + barW / 2, sy, barW, 4, 0x1a1a35,
      )

      // Bar fill
      const fill = Math.max(1, Math.round((s.val / s.max) * barW))
      const barFill = this.add.rectangle(
        -w / 2 + 36, sy, fill, 4, s.color,
      ).setOrigin(0, 0.5)

      // Numeric value
      this.add.text(w / 2 - 6, sy, String(s.val), {
        fontSize: '7px', fontFamily: 'monospace', color: '#555577',
      }).setOrigin(1, 0.5)

      container.add([barBg, barFill])
    })

    // Interactivity
    bg.setInteractive({ useHandCursor: true })
    bg.on('pointerover', () => {
      if (this.selected?.id !== char.id) {
        bg.setFillStyle(0x1a1a3a)
        bg.setStrokeStyle(2, parseInt(char.color.replace('#', ''), 16))
      }
    })
    bg.on('pointerout', () => {
      if (this.selected?.id !== char.id) {
        bg.setFillStyle(0x13132a)
        bg.setStrokeStyle(1, 0x2a2a50)
      }
    })
    bg.on('pointerdown', () => {
      this.selectCharacter(char)
      
      // Reset all other cards safely
      this.cards.forEach(c => {
        const otherBg = c.getByName('bg') as Phaser.GameObjects.Rectangle
        if (otherBg && otherBg.active) {
          otherBg.setFillStyle(0x13132a)
          otherBg.setStrokeStyle(1, 0x2a2a50)
        }
      })
      
      // Highlight selected
      if (bg.active) {
        bg.setFillStyle(0x1e1e40)
        bg.setStrokeStyle(2, parseInt(char.color.replace('#', ''), 16))
      }
    })

    this.cards.push(container)
  }

  // ── Selection ─────────────────────────────────────────────────────────────

  private selectCharacter(char: Character) {
    this.selected = char

    const confirmBtn = this.children.getByName('confirm-btn') as Phaser.GameObjects.Text
    if (!confirmBtn) return

    confirmBtn.setColor('#00e5a0')
    confirmBtn.setInteractive({ useHandCursor: true })
    confirmBtn.removeAllListeners('pointerdown')
    confirmBtn.on('pointerdown', () => {
      this.scene.start('MissionHubScene', {
        characterId: char.id,
      })
    })
  }
}
