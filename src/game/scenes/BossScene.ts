import Phaser from 'phaser'
import { PlayerEntity } from '../entities/PlayerEntity'
import { BossEntity } from '../entities/BossEntity'
import { EventBus } from '../EventBus'
import { getTicket } from '../../data/tickets'
import { getCharacter } from '../../data/characters'
import { ticketService } from '../../data/ticketService'

export interface BossSceneData {
  characterId: string
  bossId:      string
  ticketId:    string
  isDynamic?:  boolean
  ticketData?: any // DynamicTicket
}

export class BossScene extends Phaser.Scene {
  private player!:  PlayerEntity
  private boss!:    BossEntity
  private shadowGfx!: Phaser.GameObjects.Graphics

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys
  private keys!: {
    attack: Phaser.Input.Keyboard.Key
    skill:  Phaser.Input.Keyboard.Key
    defend: Phaser.Input.Keyboard.Key
  }

  private characterId: string = 'lucas'
  private bossId: string = 'joao_gomes'
  private ticketId: string = 'f01_asp_joao_gomes'
  private combatActive = false
  private gameFinished = false

  private attackLocked  = false
  private assistanceTriggered = false
  private helperIdUsed: string | undefined = undefined
  private spRecovery    = 0

  // EventBus cleanup refs (mitt has no .once())
  private onTicketClose!: (data: { id: string }) => void
  private onBossSkill!:   (data: { name: string; effect: string; duration: number }) => void

  constructor() {
    super('BossScene')
  }

  init(data: BossSceneData) {
    this.characterId  = data.characterId || 'lucas'
    this.bossId       = data.bossId      || 'joao_gomes'
    this.ticketId     = data.ticketId    || 'f01_asp_joao_gomes'
    this.combatActive = false
    this.gameFinished = false
    this.attackLocked = false
    this.assistanceTriggered = false

    // Multiplier based on priority
    let multiplier = 1.0
    if (data.isDynamic && data.ticketData) {
      const priority = data.ticketData.priority
      if (priority === 'critica') multiplier = 2.2
      else if (priority === 'alta') multiplier = 1.6
      else if (priority === 'baixa') multiplier = 0.8
    }
    
    this.events.once('create', () => {
      this.boss.setStatsMultiplier(multiplier)
      if (multiplier > 2.0) {
        this.boss.setTint(0xff0000) // CRITICAL BOSS AURA
      }
    })
  }

  create() {
    const { width, height } = this.scale
    const worldW = width * 2
    const floorY = height - 30   // Characters stand close to bottom edge

    // ── Environment ──────────────────────────────────────────────────────────
    this.add.rectangle(0, 0, worldW, height, 0x0d0d1a).setOrigin(0)
    this.createAspBackground(worldW, height, floorY)

    const laneBottom = height - 30

    this.shadowGfx = this.add.graphics().setDepth(2)

    // ── Player ───────────────────────────────────────────────────────────────
    this.player = new PlayerEntity(this, 140, laneBottom - 60, this.characterId)
    const charBody = this.player.body as Phaser.Physics.Arcade.Body
    charBody.setAllowGravity(false)

    // ── Boss (enters from the right side) ────────────────────────────────────
    this.boss = new BossEntity(this, width - 140, laneBottom - 60, this.bossId)

    // ── Camera ───────────────────────────────────────────────────────────────
    this.cameras.main.setBounds(0, 0, worldW, height)
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08)

    // ── Controls ─────────────────────────────────────────────────────────────
    this.cursors = this.input.keyboard!.createCursorKeys()
    this.keys    = {
      attack: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.Z),
      skill:  this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.X),
      defend: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.C),
    }

    // ── Notify React: selected character colour ──────────────────────────────
    const char = getCharacter(this.characterId)
    if (char) {
      EventBus.emit('player:char', {
        id: char.id, color: char.color, name: char.name, fullName: char.fullName,
      })
    }

    // ── Ticket card — React overlay ──────────────────────────────────────────
    const ticket = getTicket(this.ticketId)
    if (ticket) {
      EventBus.emit('ticket:show', {
        id:          ticket.id,
        number:      ticket.number,
        title:       ticket.title,
        priority:    ticket.priority,
        description: ticket.description,
        boss:        ticket.boss.name,
        bossId:      ticket.boss.bossId,
        openedBy:    ticket.openedBy,
        location:    ticket.location,
      })
    }

    // ── EventBus listeners ───────────────────────────────────────────────────

    // Wait for player to dismiss the ticket card, then start fight
    this.onTicketClose = ({ id }: { id: string }) => {
      if (id !== this.ticketId) return
      EventBus.off('ticket:close', this.onTicketClose)
      this.startCombat()
    }
    EventBus.on('ticket:close', this.onTicketClose)

    // Boss skill effect
    this.onBossSkill = ({ effect, duration }: { name: string; effect: string; duration: number }) => {
      if (effect === 'disable-attack') {
        this.attackLocked = true
        this.showSkillWarning('ATAQUE BLOQUEADO!', `${duration / 1000}s`)
        this.time.delayedCall(duration, () => { this.attackLocked = false })
      }
    }
    EventBus.on('boss:skill', this.onBossSkill)

    // Assistance resume listener
    EventBus.on('ui:close-assistance', () => {
      this.physics.resume()
      this.combatActive = true
    })

    // Clean up on scene shutdown
    this.events.once('shutdown', () => {
      EventBus.off('ticket:close', this.onTicketClose)
      EventBus.off('boss:skill',   this.onBossSkill)
    })

    EventBus.emit('scene:change', { scene: 'BossScene' })
  }

  update(_time: number, delta: number) {
    if (!this.combatActive || this.gameFinished) return
    if (this.player.isDead() || this.boss.defeated) return

    this.player.update(this.time.now)

    // ── Player input ─────────────────────────────────────────────────────────

    if (this.cursors.left.isDown)        this.player.move('left')
    else if (this.cursors.right.isDown)  this.player.move('right')
    else                                 this.player.move('none')

    if (this.cursors.up.isDown)          this.player.moveY('up')
    else if (this.cursors.down.isDown)   this.player.moveY('down')
    else                                 this.player.moveY('none')

    // Clamp Y to valid lane
    const laneTop = this.scale.height * 0.55
    const laneBottom = this.scale.height - 10
    
    const combatants = [this.player, this.boss] as Phaser.Physics.Arcade.Sprite[]
    combatants.forEach(entity => {
      if (entity.active) {
        const clampedY = Phaser.Math.Clamp(entity.y, laneTop, laneBottom)
        if (clampedY !== entity.y) {
          entity.setY(clampedY)
          ;(entity.body as Phaser.Physics.Arcade.Body).setVelocityY(0)
        }
      }
    })

    if (!this.attackLocked && Phaser.Input.Keyboard.JustDown(this.keys.attack)) {
      const dmg = this.player.attack()
      if (dmg > 0) this.hitBoss(dmg)
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.skill)) {
      const result = this.player.useSkill()
      if (result) {
        if (result.dmg === -1) {
          // Miguel self-stun
          this.player.setTint(0xffff00)
          this.time.delayedCall(2000, () => this.player.clearTint())
        } else if (result.dmg > 0) {
          this.hitBoss(result.dmg)
        }
      }
    }

    this.player.setDefending(this.keys.defend.isDown)

    // ── SP passive recovery ──────────────────────────────────────────────────
    this.spRecovery += delta
    if (this.spRecovery >= 2000) {
      this.player.recoverSp(5)
      this.spRecovery = 0
    }

    // ── Boss AI ───────────────────────────────────────────────────────────────
    const aiResult = this.boss.updateAI(this.player.x, this.player.y, this.time.now)

    if (aiResult.usedSkill) {
      // Emit skill event — handled by onBossSkill above
      EventBus.emit('boss:skill', {
        name:     this.boss.bossData.skill.name,
        effect:   'disable-attack',
        duration: 10_000,
      })
    }

    if (aiResult.attacked) {
      // Only land hit if close enough
      const dist = Phaser.Math.Distance.Between(
        this.player.x, this.player.y, this.boss.x, this.boss.y,
      )
      if (dist < 100 && Math.abs(this.player.y - this.boss.y) < 40) {
        this.player.takeDamage(aiResult.attackDmg)
      }
    }

    // ── Depth sort and Shadows ──────────────────────────────────────────────
    this.player.setDepth(10 + this.player.y / 10)
    if (this.boss.active && !this.boss.defeated) {
      this.boss.setDepth(10 + this.boss.y / 10)
    }

    this.shadowGfx.clear()
    this.shadowGfx.fillStyle(0x000000, 0.22)
    this.shadowGfx.fillEllipse(this.player.x, this.player.y + 2, 48, 11)
    if (this.boss.active && !this.boss.defeated) {
      // Boss has scale 1.5, shadow is bigger
      this.shadowGfx.fillEllipse(this.boss.x, this.boss.y + 2, 72, 16)
    }

    // ── Assistance Trigger ──────────────────────────────────────────────────
    if (!this.assistanceTriggered && this.boss.checkAssistanceTrigger()) {
      this.assistanceTriggered = true
      this.triggerAssistance()
    }

    // ── Win / loss checks ─────────────────────────────────────────────────────
    if (this.player.isDead()) this.finishGame(false)
    if (this.boss.defeated)   this.finishGame(true)
  }

  // ── Combat flow ───────────────────────────────────────────────────────────

  private startCombat() {
    this.combatActive = true
    this.boss.startCombat()
    // Boss entrance: walks a little toward player
    this.time.delayedCall(300, () => {
      if (this.boss.active) {
        this.boss.showQuote()
      }
    })
  }

  private hitBoss(playerDmg: number) {
    const dist = Phaser.Math.Distance.Between(
      this.player.x, this.player.y, this.boss.x, this.boss.y,
    )
    if (dist > 110) return

    const finalDmg = this.boss.takeDamage(playerDmg)
    if (finalDmg > 0) {
      this.showDamageNumber(this.boss.x, this.boss.y - 40, finalDmg)
      // Knockback boss slightly
      const dir = this.boss.x > this.player.x ? 1 : -1
      this.boss.setVelocityX(dir * 140)
      this.time.delayedCall(120, () => {
        if (this.boss.active) this.boss.setVelocityX(0)
      })
    }
  }

  private triggerAssistance() {
    this.physics.pause()
    this.combatActive = false
    
    // Map ticket to category (fallback to 'ERP' if generic)
    const category = 'Hardware' // In a real scenario, this comes from ticket data
    
    EventBus.emit('assistance:request', {
      category: category,
      description: `ERRO CRÍTICO detectado no sistema da ${this.boss.bossData.department}. Precisamos de um especialista!`,
      onResolve: (success: boolean, helper: any) => {
        if (success) {
          this.helperIdUsed = helper.id
          this.showSkillWarning('AJUDA RECEBIDA!', `${helper.name} resolveu o conflito!`)
          this.hitBoss(this.player.stats.atk * 10) // Massive damage blow
        } else {
          this.showSkillWarning('FALHA TÉCNICA!', 'O suporte não conseguiu resolver.')
          this.player.takeDamage(20) // Penalize failure
        }
      }
    })
  }

  private finishGame(win: boolean) {
    if (this.gameFinished) return
    this.gameFinished = true

    if (win) {
      this.player.playVictory()
      this.showWinText()
      
      let ticketTitle = 'Chamado Técnico'
      let finalXp = 100

      if (this.ticketId.includes('dynamic')) {
        const dynamic = ticketService.getDynamic().find(t => t.id === this.ticketId)
        if (dynamic) {
          ticketTitle = dynamic.title
          finalXp = dynamic.priority === 'critica' ? 400 : 200
        }
      } else {
        const staticTicket = getTicket(this.ticketId)
        if (staticTicket) {
          ticketTitle = staticTicket.title
          finalXp = 100
        }
      }

      this.time.delayedCall(1500, () => {
        EventBus.emit('mission:complete', {
          title: ticketTitle,
          xp: finalXp,
          characterId: this.characterId,
          helperId: this.helperIdUsed
        })
      })
    } else {
      this.time.delayedCall(600, () => {
        EventBus.emit('game:over', {
          win,
          floor:     1,
          character: this.characterId,
        })
      })
    }
  }

  // ── Visual helpers ────────────────────────────────────────────────────────

  private showDamageNumber(x: number, y: number, dmg: number, color = '#ffd600') {
    const text = this.add.text(x, y, String(dmg), {
      fontSize: '16px', fontFamily: 'monospace', color, fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(20)
    this.tweens.add({
      targets: text, y: y - 50, alpha: 0, duration: 750,
      onComplete: () => text.destroy(),
    })
  }

  private showSkillWarning(title: string, sub: string) {
    const { width, height } = this.scale
    const t1 = this.add.text(width / 2, height / 2 - 20, title, {
      fontSize: '18px', fontFamily: 'monospace', color: '#ff4444',
      fontStyle: 'bold', stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(50)
    const t2 = this.add.text(width / 2, height / 2 + 8, sub, {
      fontSize: '11px', fontFamily: 'monospace', color: '#ff9999',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(50)

    this.tweens.add({
      targets: [t1, t2], alpha: 0, duration: 600, delay: 1400,
      onComplete: () => { t1.destroy(); t2.destroy() },
    })
  }

  private showWinText() {
    const { width, height } = this.scale
    const text = this.add.text(width / 2, height / 2, 'CHAMADO RESOLVIDO!', {
      fontSize: '24px', fontFamily: 'monospace',
      color: '#00e5a0', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(50).setAlpha(0)
    this.tweens.add({ targets: text, alpha: 1, duration: 500 })
  }

  // ── ASP Supermarket background ─────────────────────────────────────────────

  private createAspBackground(worldW: number, height: number, floorY: number) {
    const gfx = this.add.graphics()
    
    // Deep dark wall
    gfx.fillStyle(0x181820)
    gfx.fillRect(0, 0, worldW, height)
    
    // Wall green strip
    gfx.fillStyle(0x1c3125)
    gfx.fillRect(0, height * 0.45, worldW, height * 0.55)

    // Ceiling lighting
    gfx.fillStyle(0xaaddaa, 0.6)
    gfx.fillRect(0, 6, worldW, 12)
    gfx.fillStyle(0x44cc88, 0.1)
    gfx.fillRect(0, 18, worldW, height * 0.10)

    // Gondola shelves (ISOMETRIC 3D)
    const gondolaH    = floorY - height * 0.25 - 20
    const gondolaTop  = height * 0.25
    const dx = 22 // 3D depth X
    const dy = -14 // 3D depth Y
    const productColors = [0x8A2E2E, 0x345287, 0xC48A27, 0x2D6B37, 0x6B3E6A, 0xA85A20]

    for (let gx = 60; gx < worldW - 60; gx += 260) {
      const sw = 180
      
      // Side panel depth
      gfx.fillStyle(0x221815)
      gfx.beginPath(); gfx.moveTo(gx + sw, gondolaTop); gfx.lineTo(gx + sw + dx, gondolaTop + dy); gfx.lineTo(gx + sw + dx, gondolaTop + gondolaH + dy); gfx.lineTo(gx + sw, gondolaTop + gondolaH); gfx.fillPath()
      
      // Top panel depth
      gfx.fillStyle(0x443530)
      gfx.beginPath(); gfx.moveTo(gx, gondolaTop); gfx.lineTo(gx + dx, gondolaTop + dy); gfx.lineTo(gx + sw + dx, gondolaTop + dy); gfx.lineTo(gx + sw, gondolaTop); gfx.fillPath()

      // Gondola front panel
      gfx.fillStyle(0x3a2820)
      gfx.fillRect(gx, gondolaTop, sw, gondolaH)
      
      // Ambient drop shadow
      gfx.fillStyle(0x000000, 0.5)
      gfx.fillRect(gx, gondolaTop + gondolaH, sw + dx, 25)

      for (let sy = 0; sy < 4; sy++) {
        const rowY = gondolaTop + sy * (gondolaH / 4)
        
        // Shelf Board Top 3D Face
        gfx.fillStyle(0x554035)
        gfx.beginPath(); gfx.moveTo(gx - 4, rowY); gfx.lineTo(gx - 4 + dx, rowY + dy); gfx.lineTo(gx + sw + 4 + dx, rowY + dy); gfx.lineTo(gx + sw + 4, rowY); gfx.fillPath()
        
        // Shelf front bar
        gfx.fillStyle(0x4a3225)
        gfx.fillRect(gx - 4, rowY, sw + 8, 5)
        
        // 3D Products
        if (sy < 3) {
          for (let px = 0; px < 5; px++) {
            const pw = 28
            const prx = gx + 10 + px * 34
            const pry = rowY + 10
            const prh = 24
            
            // Front
            gfx.fillStyle(productColors[(px + sy + Math.floor(gx)) % productColors.length], 0.8)
            gfx.fillRect(prx, pry, pw, prh)
            
            // Side
            gfx.fillStyle(0x000000, 0.3)
            gfx.beginPath(); gfx.moveTo(prx + pw, pry); gfx.lineTo(prx + pw + 6, pry - 4); gfx.lineTo(prx + pw + 6, pry + prh - 4); gfx.lineTo(prx + pw, pry + prh); gfx.fillPath()
            
            // Top
            gfx.fillStyle(0xffffff, 0.1)
            gfx.beginPath(); gfx.moveTo(prx, pry); gfx.lineTo(prx + 6, pry - 4); gfx.lineTo(prx + pw + 6, pry - 4); gfx.lineTo(prx + pw, pry); gfx.fillPath()
            
            // Highlight
            gfx.fillStyle(0xffffff, 0.15)
            gfx.fillRect(prx + 2, pry + 4, pw - 6, 4)
          }
        }
      }

      // Aisle sign (Neo-Arcade style)
      const signs = ['FLV', 'PADARIA', 'AÇOUGUE', 'BEBIDAS', 'LIMPEZA', 'FRIOS']
      const signIdx = Math.floor((gx / 260)) % signs.length
      
      const signCol = 0x00ff88
      gfx.fillStyle(0x0a1510)
      gfx.fillRect(gx + sw / 2 - 40, gondolaTop - 35, 80, 20)
      gfx.lineStyle(1, signCol)
      gfx.strokeRect(gx + sw / 2 - 40, gondolaTop - 35, 80, 20)
      
      this.add.text(gx + sw / 2, gondolaTop - 25, signs[signIdx], {
        fontSize: '11px', fontFamily: 'monospace', color: '#00ff88', fontStyle: 'bold'
      }).setOrigin(0.5).setShadow(0, 0, '#00ff88', 8, false, true)
    }

    // Floor tiles — Dim gritty tiles with 2.5D vanishing lines
    for (let tx = 0; tx < worldW; tx += 64) {
      gfx.fillStyle(tx % 128 === 0 ? 0x151520 : 0x11111a)
      gfx.fillRect(tx, floorY, 64, height - floorY)
    }

    // Floor horizon baseline shadow
    gfx.fillStyle(0x000000, 0.8)
    gfx.fillRect(0, floorY, worldW, 20)
    gfx.fillStyle(0xffffff, 0.08)
    gfx.fillRect(0, floorY, worldW, 2)
  }
}
