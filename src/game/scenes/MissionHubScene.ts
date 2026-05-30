import Phaser from 'phaser'
import { EventBus } from '../EventBus'
import { PlayerHubEntity } from '../entities/PlayerHubEntity'
import { CHARACTERS } from '../../data/characters'

export class MissionHubScene extends Phaser.Scene {
  private player: PlayerHubEntity | null = null
  private selectedCharacterId: string = 'lucas'
  private mural: Phaser.GameObjects.Rectangle | null = null
  private interactHint: Phaser.GameObjects.Text | null = null
  private helpText: Phaser.GameObjects.Text | null = null
  private safeZoneText: Phaser.GameObjects.Text | null = null
  private safeZones: Phaser.Geom.Rectangle[] = []
  private bugs: Phaser.Physics.Arcade.Group | null = null

  constructor() {
    super('MissionHubScene')
  }

  init(data: { characterId: string }) {
    this.selectedCharacterId = data.characterId || 'lucas'
  }

  create() {
    const { height: _height } = this.scale
    const mapW = 1200
    const mapH = 800

    // Set world bounds (Office size)
    this.physics.world.setBounds(0, 0, mapW, mapH)

    // ── BACKGROUND (Office Floor) ──────────────────────────────────────────
    // Base tile floor, super moody dark tone
    const tileFloor = this.add.tileSprite(0, 0, mapW, mapH, 'tile-floor').setOrigin(0)
    tileFloor.setTint(0x2a2a3a)

    // Global shadow edge vignette
    const vGfx = this.add.graphics()
    vGfx.fillStyle(0x000000, 0.4)
    vGfx.fillRect(0, 0, mapW, 40)
    vGfx.fillRect(0, mapH - 40, mapW, 40)
    vGfx.fillRect(0, 0, 40, mapH)
    vGfx.fillRect(mapW - 40, 0, 40, mapH)

    // ── SCENERY (Office Obstacles) ─────────────────────────────────────────
    const obstacles = this.physics.add.staticGroup()

    // 1. Server Room (Safe Zone 1)
    const serverWall = this.add.tileSprite(900, 200, 20, 400, 'tile-wall').setOrigin(0)
    serverWall.setTint(0x3a3a70)
    obstacles.add(serverWall)
    this.add.text(920, 180, 'SALA DE SERVIDORES', { fontSize: '10px', color: '#6688ff', fontStyle: 'bold' })
    this.safeZones.push(new Phaser.Geom.Rectangle(900, 150, 300, 500))

    // Server Room Glow (Neon atmosphere)
    const serverGlow = this.add.graphics()
    for (let c=0; c < 5; c++) {
      serverGlow.fillStyle(0x00bbff, 0.04 * (5 - c))
      serverGlow.fillRect(920 - c * 4, 150 - c * 4, 280 + c * 8, 500 + c * 8)
    }

    // 2. Refeitório - Loja 208 (Safe Zone 2)
    const refX = 100
    const refY = 600
    
    // Distinct tile-floor for cafeteria
    this.add.tileSprite(refX, refY, 300, 200, 'tile-floor').setOrigin(0).setTint(0x334433)
    this.add.rectangle(refX, refY, 300, 200).setOrigin(0).setStrokeStyle(1, 0x44ff88, 0.3)
    this.add.text(refX + 10, refY + 10, 'REFEITÓRIO (LOJA 208)', { fontSize: '10px', color: '#44cc88' })
    this.safeZones.push(new Phaser.Geom.Rectangle(refX, refY, 300, 200))
    
    // Furniture for cafeteria (isometric look)
    for(let i=0; i<2; i++) {
        const tx = refX + 80 + i*120
        const ty = refY + 100
        this.add.rectangle(tx, ty + 20, 70, 24, 0x000000).setOrigin(0.5).setAlpha(0.6) // ambient shadow
        
        // Desk Side/Front
        this.add.rectangle(tx, ty + 5, 60, 20, 0x1a2a1a).setOrigin(0.5)
        // Desk Top
        this.add.rectangle(tx, ty - 10, 60, 30, 0x2a3a2a).setOrigin(0.5).setStrokeStyle(1, 0x448844)

        const table = this.add.rectangle(tx, ty, 60, 30).setVisible(false)
        obstacles.add(table)
        this.add.text(tx, ty + 10, 'MESA', { fontSize: '7px', color: '#557755' }).setOrigin(0.5)
    }

    // West Side: Developer Desks
    for (let i = 0; i < 3; i++) {
        const dx = 200
        const dy = 200 + i * 180
        this.createDesk(dx, dy, obstacles)
        this.createDesk(dx + 120, dy, obstacles)
    }

    // ── MURAL DE CHAMADOS (INTERACTIVE) ────────────────────────────────────
    // Mural drop shadow
    this.add.rectangle(600, 65, 250, 20, 0x000000).setOrigin(0.5).setAlpha(0.5)
    this.mural = this.add.rectangle(600, 60, 240, 60, 0x1f1f33).setStrokeStyle(2, 0xffd600) as any
    // Small glowing border
    this.add.rectangle(600, 60, 244, 64, 0x000000, 0).setStrokeStyle(1, 0xffd600, 0.4)
    
    this.add.text(600, 60, '📋 MURAL DE CHAMADOS\n[ INTERAGIR ]', { 
      fontSize: '12px', 
      align: 'center', 
      fontFamily: 'monospace',
      color: '#ffd600'
    }).setOrigin(0.5)

    // Interaction Hint
    this.interactHint = this.add.text(0, 0, '[ ESPAÇO ] PARA ABRIR', {
        fontSize: '10px',
        fontFamily: 'monospace',
        backgroundColor: '#ffd600',
        color: '#000000',
        padding: { x: 6, y: 3 }
    }).setOrigin(0.5).setVisible(false).setDepth(200)

    // ── PLAYER ─────────────────────────────────────────────────────────────
    this.player = new PlayerHubEntity(this, 150, 400, this.selectedCharacterId)
    this.physics.add.collider(this.player, obstacles)

    // Camera following
    this.cameras.main.setBounds(0, 0, mapW, mapH)
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1)
    
    // UI HUD (Fixed to Screen)
    const hudContainer = this.add.container(0, 0).setScrollFactor(0).setDepth(1000)
    const char = CHARACTERS.find(c => c.id === this.selectedCharacterId)
    
    this.helpText = this.add.text(20, 20, 'WASD/Setas: MOVER | ESPAÇO: INTERAGIR', {
        fontSize: '10px',
        fontFamily: 'monospace',
        color: '#7777aa',
        backgroundColor: '#000000aa',
        padding: { x: 5, y: 3 }
    }).setScrollFactor(0).setDepth(1000)
    
    this.safeZoneText = this.add.text(this.scale.width / 2, 40, '🛡️ ZONA SEGURA (REFEITÓRIO)', {
        fontSize: '12px',
        fontFamily: 'monospace',
        color: '#44ff88',
        backgroundColor: '#00000088',
        padding: { x: 10, y: 5 }
    }).setOrigin(0.5).setVisible(false).setScrollFactor(0)

    hudContainer.add([this.helpText, this.safeZoneText])

    this.add.text(20, 20, `[ HUB ] ${char?.name || 'USER'} NO ESCRITÓRIO`, {
        fontSize: '11px',
        fontFamily: 'monospace',
        color: char?.color || '#00e5a0',
        backgroundColor: '#00000088',
        padding: { x: 8, y: 4 }
    }).setScrollFactor(0)

    // ── BUGS (Ambient Enemies) ─────────────────────────────────────────────
    this.bugs = this.physics.add.group()
    for (let i = 0; i < 8; i++) {
        this.spawnBug(mapW, mapH)
    }

    this.physics.add.overlap(this.player, this.bugs, (_p, b: any) => {
        const x = b.x; 
        const y = b.y;
        b.destroy(); // Remove physics immediately
        
        // Floating Text
        const txt = this.add.text(x, y - 10, '+1 XP', { fontSize: '8px', color: '#00e5a0' })
            .setOrigin(0.5)
            .setDepth(500);
            
        this.tweens.add({
            targets: txt,
            y: y - 30,
            alpha: 0,
            duration: 800,
            onComplete: () => txt.destroy()
        });
    })

    // Keyboard interaction
    this.input.keyboard?.on('keydown-SPACE', () => this.tryInteract())
    this.input.keyboard?.on('keydown-E', () => this.tryInteract())

    EventBus.emit('scene:change', { scene: 'MissionHubScene' })
  }

  private createDesk(x: number, y: number, group: Phaser.Physics.Arcade.StaticGroup) {
      // Huge ambient desk drop shadow
      this.add.rectangle(x, y + 25, 100, 30, 0x000000).setOrigin(0.5).setAlpha(0.6)
      
      // Isometric Desk Construction
      const gfx = this.add.graphics()
      
      // Desk Side/Front (depth)
      gfx.fillStyle(0x181825, 1)
      gfx.fillRect(x - 45, y - 10, 90, 45)
      
      // Desk Top (lit)
      gfx.fillStyle(0x2a2a40, 1)
      gfx.fillRect(x - 45, y - 22, 90, 30)
      
      // Outline
      gfx.lineStyle(1, 0x448866, 0.8)
      gfx.strokeRect(x - 45, y - 22, 90, 30)
      
      // Hitbox is just the physical center
      const desk = this.add.rectangle(x, y, 90, 35).setVisible(false)
      group.add(desk)
      
      this.add.text(x, y + 20, 'DEV DESK', { fontSize: '8px', color: '#666688', fontFamily: 'monospace' }).setOrigin(0.5)
      
      // Dual Monitors with heavy glow (cyberpunk vibe)
      this.add.rectangle(x - 25, y - 30, 28, 18, 0x0a0a15).setStrokeStyle(1, 0x00e5a0, 0.8)
      this.add.rectangle(x + 25, y - 30, 28, 18, 0x0a0a15).setStrokeStyle(1, 0x00e5a0, 0.8)
      
      const screenGlow = this.add.graphics()
      screenGlow.fillStyle(0x00e5a0, 0.15)
      screenGlow.fillEllipse(x - 25, y - 10, 40, 15)
      screenGlow.fillEllipse(x + 25, y - 10, 40, 15)
  }

  private spawnBug(mapW: number, mapH: number): void {
      if (!this.bugs) return
      
      let x = Phaser.Math.Between(100, mapW - 100)
      let y = Phaser.Math.Between(100, mapH - 100)
      
      // Don't spawn in safe zones
      let inSafe = false
      for (const zone of this.safeZones) {
          if (zone.contains(x, y)) inSafe = true
      }
      
      if (inSafe) return this.spawnBug(mapW, mapH)

      // Use enemy-basic sprite (128×168 texture from BootScene) at hub scale
      // Scale 0.36 → ≈46×60px — visible and readable as a threat, not tiny
      const bug = this.physics.add.sprite(x, y, 'enemy-basic', 0)
      bug.setScale(0.36)
      ;(bug.body as Phaser.Physics.Arcade.Body).setAllowGravity(false)
      this.bugs.add(bug)

      // Play idle animation if registered
      if (this.anims.exists('enemy-basic-idle')) bug.anims.play('enemy-basic-idle', true)

      this.tweens.add({
          targets: bug,
          x: x + Phaser.Math.Between(-50, 50),
          y: y + Phaser.Math.Between(-50, 50),
          duration: 2000 + Math.random() * 2000,
          yoyo: true,
          repeat: -1
      })
  }

  private tryInteract() {
      if (!this.player || !this.mural) return

      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.mural.x, this.mural.y)
      if (dist < 120) {
          EventBus.emit('mission:hub-interact', { characterId: this.selectedCharacterId })
      }
  }

  update() {
    if (this.player) {
      this.player.update()
      
      // Update Safe Zone status
      let inSafeZone = false
      let zoneName = ''
      for (const zone of this.safeZones) {
          if (zone.contains(this.player.x, this.player.y)) {
              inSafeZone = true
              zoneName = zone.y > 500 ? 'REFEITÓRIO' : 'SALA DE SERVIDORES'
              break
          }
      }

      if (this.safeZoneText) {
          this.safeZoneText.setVisible(inSafeZone).setText(`🛡️ ZONA SEGURA (${zoneName})`)
      }

      // Update interaction hint
      if (this.mural && this.interactHint) {
          const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.mural.x, this.mural.y)
          if (dist < 120) {
              this.interactHint.setPosition(this.player.x, this.player.y - 50).setVisible(true)
          } else {
              this.interactHint.setVisible(false)
          }
      }
    }
  }
}
