import Phaser from 'phaser'
import { EventBus } from '../EventBus'
import { getCharacter } from '../../data/characters'
import { TICKETS } from '../../data/tickets'

// ── Layout ────────────────────────────────────────────────────────────────────
const WORLD_W        = 1280 * 5   // 5 screens — room for 3 waves + padding
const LANE_TOP       = 480        // y: top of vertical movement lane
const LANE_BOTTOM    = 630        // y: bottom / floor contact
const PLAYER_SPEED   = 180
const ENEMY_SPEED    = 80
const ATTACK_REACH_X = 110
const ATTACK_REACH_Y = 75

// Wave definitions  — count: enemies per wave, advanceX: camera target after clear
const WAVES = [
  { count: 3, advanceX: 480  },
  { count: 4, advanceX: 960  },
  { count: 2, advanceX: 1440, isBoss: true },
] as const

interface GameSceneData {
  characterId:  string
  ticketIndex?: number
}

interface EnemySlot {
  sprite: Phaser.Physics.Arcade.Sprite
  hp:     number
}

// ─────────────────────────────────────────────────────────────────────────────
export class GameScene extends Phaser.Scene {

  // ── Identity ─────────────────────────────────────────────────────────────
  private characterId        = 'lucas'
  private currentTicketIndex = 0

  // ── Player ───────────────────────────────────────────────────────────────
  private player!:      Phaser.Physics.Arcade.Sprite
  private cursors!:     Phaser.Types.Input.Keyboard.CursorKeys
  private keyW!:        Phaser.Input.Keyboard.Key
  private keyA!:        Phaser.Input.Keyboard.Key
  private keyS!:        Phaser.Input.Keyboard.Key
  private keyD!:        Phaser.Input.Keyboard.Key
  private keyZ!:        Phaser.Input.Keyboard.Key
  private isAttacking   = false

  // ── HUD state (mirrored to React) ────────────────────────────────────────
  private playerHp    = 100
  private playerMaxHp = 100
  private playerSp    = 50
  private playerMaxSp = 100

  // ── Enemies ──────────────────────────────────────────────────────────────
  private enemies: EnemySlot[] = []

  // ── Wave ─────────────────────────────────────────────────────────────────
  private waveIndex    = 0
  private cameraAdv    = false
  private gameFinished = false
  private leftBound    = 0

  // ── Parallax sprites ─────────────────────────────────────────────────────
  private farBg!: Phaser.GameObjects.TileSprite
  private midBg!: Phaser.GameObjects.TileSprite

  // ── Shadow layer ─────────────────────────────────────────────────────────
  private shadowGfx!: Phaser.GameObjects.Graphics

  constructor() { super('GameScene') }

  // ─────────────────────────────────────────────────────────────────────────
  init(data: GameSceneData) {
    this.characterId        = data.characterId || 'lucas'
    this.currentTicketIndex = data.ticketIndex ?? 0
    this.waveIndex          = 0
    this.cameraAdv          = false
    this.gameFinished       = false
    this.leftBound          = 0
    this.isAttacking        = false
    this.enemies            = []
  }

  // ─────────────────────────────────────────────────────────────────────────
  create() {
    const { width, height } = this.scale

    // ── 1. Generate enemy placeholder texture (once per game lifecycle) ───
    this.buildEnemyTexture()

    // ── 2. Background: solid base + 2 parallax layers ─────────────────────
    this.add.rectangle(0, 0, WORLD_W, height, 0x0d0d1a).setOrigin(0).setDepth(-30)
    this.buildFarLayer(width, height)
    this.buildMidLayer(width, height)

    // ── 3. Floor: granilite + bright baseline ─────────────────────────────
    this.buildFloor(width, height)

    // ── 3b. OFERTA! ceiling banners (world-space, sway tween) ─────────────
    this.buildBanners()

    // ── 4. Shadow graphics drawn each frame under characters ──────────────
    this.shadowGfx = this.add.graphics().setDepth(4)

    // ── 5. Player sprite ─────────────────────────────────────────────────
    const laneMid = Math.round((LANE_TOP + LANE_BOTTOM) / 2)
    this.player = this.physics.add.sprite(120, laneMid, this.characterId, 0)
    this.player.setScale(1.5).setOrigin(0.5, 1.0).setDepth(10 + laneMid / 10)
    this.player.setCollideWorldBounds(false)

    const pb = this.player.body as Phaser.Physics.Arcade.Body
    pb.setAllowGravity(false)
    pb.setSize(40, 72)
    pb.setOffset(44, 96)   // centre within the 128-wide frame at scale 1.5

    if (this.anims.exists(`${this.characterId}-idle`))
      this.player.anims.play(`${this.characterId}-idle`, true)

    // ── 4b. Idle breathing tween — subtle scaleY pulse on the player ──────
    // Runs continuously; doesn't interfere with frame-based animations.
    this.tweens.add({
      targets:  this.player,
      scaleY:   1.5 * 1.022,   // base scale 1.5 → 1.5×1.022 ≈ 1.533
      duration: 750,
      yoyo:     true,
      repeat:   -1,
      ease:     'Sine.easeInOut',
    })

    // ── 6. Camera ─────────────────────────────────────────────────────────
    this.cameras.main.setBounds(0, 0, WORLD_W, height)

    // ── 7. Controls ──────────────────────────────────────────────────────
    this.cursors = this.input.keyboard!.createCursorKeys()
    this.keyW = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W)
    this.keyA = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A)
    this.keyS = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S)
    this.keyD = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    this.keyZ = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.Z)

    // ── 8. Push player data to React HUD ─────────────────────────────────
    const char = getCharacter(this.characterId)
    if (char) {
      this.playerMaxHp = char.stats.hp
      this.playerHp    = char.stats.hp
      this.playerMaxSp = char.stats.sp
      this.playerSp    = Math.round(char.stats.sp * 0.5)
      EventBus.emit('player:char', {
        id: char.id, color: char.color,
        name: char.name, fullName: char.fullName,
      })
    }
    this.emitStats()
    EventBus.emit('scene:change', { scene: 'GameScene' })

    // Show ticket card overlay
    const ticket = TICKETS[this.currentTicketIndex]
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

    // ── 9. First wave (slight delay so player can orient) ─────────────────
    EventBus.emit('wave:start', { current: 1, total: WAVES.length })
    this.time.delayedCall(1200, () => this.spawnWave())
  }

  // ─────────────────────────────────────────────────────────────────────────
  update(_t: number, _d: number) {
    if (this.gameFinished) return

    // Parallax — every frame regardless of state
    const sx = this.cameras.main.scrollX
    if (this.farBg) this.farBg.tilePositionX = sx * 0.18
    if (this.midBg) this.midBg.tilePositionX = sx * 0.45
    // Floor granilite scrolls with camera 1:1 (world-space feel)
    const ft = (this as any)._floorTile as Phaser.GameObjects.TileSprite | undefined
    if (ft) ft.tilePositionX = sx

    this.handleInput()
    this.tickEnemies()
    this.drawShadows()
  }

  // ── Input + player movement ───────────────────────────────────────────────

  private handleInput() {
    const body = this.player.body as Phaser.Physics.Arcade.Body

    // Attack fires independently of movement lockout (brief lockout inside doAttack)
    if (Phaser.Input.Keyboard.JustDown(this.keyZ)) {
      this.doAttack()
      return   // skip movement for this frame to commit to attack frame
    }

    if (this.isAttacking) return  // keep still while animation plays

    const goLeft  = this.cursors.left.isDown  || this.keyA.isDown
    const goRight = this.cursors.right.isDown || this.keyD.isDown
    const goUp    = this.cursors.up.isDown    || this.keyW.isDown
    const goDown  = this.cursors.down.isDown  || this.keyS.isDown

    let vx = 0, vy = 0
    if (goLeft)  { vx = -PLAYER_SPEED; this.player.setFlipX(true)  }
    if (goRight) { vx =  PLAYER_SPEED; this.player.setFlipX(false) }
    if (goUp)    vy = -PLAYER_SPEED * 0.7
    if (goDown)  vy =  PLAYER_SPEED * 0.7

    if (vx !== 0 && vy !== 0) { vx *= 0.707; vy *= 0.707 }

    body.setVelocity(vx, vy)

    // Lane clamp
    const cy = Phaser.Math.Clamp(this.player.y, LANE_TOP, LANE_BOTTOM)
    if (cy !== this.player.y) { this.player.setY(cy); body.setVelocityY(0) }

    // Left-bound — player cannot retreat past cleared wave checkpoint
    if (this.player.x < this.leftBound + 30) {
      this.player.setX(this.leftBound + 30)
      body.setVelocityX(0)
    }

    // Depth sort (closer to camera bottom = rendered in front)
    this.player.setDepth(10 + this.player.y / 10)

    // Animation
    const moving = vx !== 0 || vy !== 0
    const walkKey = `${this.characterId}-walk`
    const idleKey = `${this.characterId}-idle`

    if (moving) {
      if (this.anims.exists(walkKey) && this.player.anims.currentAnim?.key !== walkKey)
        this.player.anims.play(walkKey, true)
    } else {
      if (this.anims.exists(idleKey) && this.player.anims.currentAnim?.key !== idleKey)
        this.player.anims.play(idleKey, true)
    }
  }

  private doAttack() {
    this.isAttacking = true
    const body = this.player.body as Phaser.Physics.Arcade.Body
    body.setVelocity(0, 0)

    const atkKey = `${this.characterId}-attack-punch`
    if (this.anims.exists(atkKey))
      this.player.anims.play(atkKey, true)
    else
      this.player.setFrame(2)   // fallback: static attack frame

    // Hit check — every live enemy in melee range
    for (const slot of this.enemies) {
      if (!slot.sprite.active) continue
      const dx = Math.abs(this.player.x - slot.sprite.x)
      const dy = Math.abs(this.player.y - slot.sprite.y)
      if (dx < ATTACK_REACH_X && dy < ATTACK_REACH_Y) {
        this.damageEnemy(slot, 1)
      }
    }

    this.time.delayedCall(320, () => {
      this.isAttacking = false
      const idleKey = `${this.characterId}-idle`
      if (this.anims.exists(idleKey))
        this.player.anims.play(idleKey, true)
      else
        this.player.setFrame(0)
    })
  }

  // ── Enemy AI tick ─────────────────────────────────────────────────────────

  private tickEnemies() {
    for (const slot of this.enemies) {
      if (!slot.sprite.active) continue

      const dx = this.player.x - slot.sprite.x
      const dy = this.player.y - slot.sprite.y

      // Walk toward player
      const vx = dx > 0 ? ENEMY_SPEED : -ENEMY_SPEED
      const vy = Math.abs(dy) > 40 ? (dy > 0 ? ENEMY_SPEED * 0.5 : -ENEMY_SPEED * 0.5) : 0

      ;(slot.sprite.body as Phaser.Physics.Arcade.Body).setVelocity(vx, vy)
      slot.sprite.setFlipX(dx < 0)

      // Lane clamp
      const cy = Phaser.Math.Clamp(slot.sprite.y, LANE_TOP, LANE_BOTTOM)
      if (cy !== slot.sprite.y) {
        slot.sprite.setY(cy)
        ;(slot.sprite.body as Phaser.Physics.Arcade.Body).setVelocityY(0)
      }

      // Depth sort
      slot.sprite.setDepth(9 + slot.sprite.y / 10)
    }
  }

  // ── Enemy damage & death ─────────────────────────────────────────────────

  private damageEnemy(slot: EnemySlot, amount: number) {
    slot.hp -= amount

    // ── 6. White hit flash (100ms) ───────────────────────────────────────
    slot.sprite.setTint(0xffffff)
    this.time.delayedCall(100, () => { if (slot.sprite.active) slot.sprite.clearTint() })

    // ── 5. Camera shake on hit ────────────────────────────────────────────
    this.cameras.main.shake(150, 0.008)

    // ── 7. Red damage number floating up ─────────────────────────────────
    const dmgVal = amount * 8
    const xJitter = Phaser.Math.Between(-12, 12)
    const txt = this.add.text(
      slot.sprite.x + xJitter,
      slot.sprite.y - 50,
      `+${dmgVal}`,
      {
        fontSize:        '16px',
        fontFamily:      'monospace',
        color:           '#ff3333',
        fontStyle:       'bold',
        stroke:          '#000000',
        strokeThickness: 4,
      },
    ).setOrigin(0.5).setDepth(70)

    this.tweens.add({
      targets:  txt,
      y:        txt.y - 52,
      alpha:    0,
      scaleX:   1.3,
      scaleY:   1.3,
      duration: 750,
      ease:     'Quad.easeOut',
      onComplete: () => txt.destroy(),
    })

    if (slot.hp <= 0) this.killEnemy(slot)
  }

  private killEnemy(slot: EnemySlot) {
    slot.sprite.setTint(0xff4444)
    this.tweens.add({
      targets: slot.sprite, scaleY: 0, y: slot.sprite.y + 20,
      duration: 220, ease: 'Quad.easeIn',
      onComplete: () => { slot.sprite.destroy() },
    })
    this.playerSp = Math.min(this.playerMaxSp, this.playerSp + 8)
    this.emitStats()
    this.checkWaveCleared()
  }

  // ── Wave system ───────────────────────────────────────────────────────────

  private spawnWave() {
    if (this.gameFinished) return
    const wave    = WAVES[this.waveIndex]
    const spawnX  = this.cameras.main.scrollX + this.scale.width + 80
    const spacing = 90

    for (let i = 0; i < wave.count; i++) {
      const x = spawnX + i * spacing
      const y = Phaser.Math.Between(LANE_TOP + 20, LANE_BOTTOM - 10)

      const isBossWave = 'isBoss' in wave && wave.isBoss && i === 0
      const key = isBossWave ? this.getBossTextureKey() : 'enemy-rect'

      const sprite = this.physics.add.sprite(x, y, key)
      sprite.setOrigin(0.5, 1.0)
      sprite.setDepth(9 + y / 10)
      ;(sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false)
      ;(sprite.body as Phaser.Physics.Arcade.Body).setSize(36, 76)

      if (isBossWave) {
        sprite.setScale(1.8)
        sprite.setTint(0xff4400)
        // Reveal boss HP bar in HUD
        const ticket = TICKETS[this.currentTicketIndex]
        const bossHp = ticket?.boss.hp ?? 200
        EventBus.emit('boss:hp', { current: bossHp, max: bossHp })
      } else {
        sprite.setScale(1.0)
      }

      // Click to damage (accessibility / debug convenience)
      sprite.setInteractive()
      sprite.on('pointerdown', () => {
        const found = this.enemies.find(s => s.sprite === sprite)
        if (found) this.damageEnemy(found, 1)
      })

      this.enemies.push({ sprite, hp: isBossWave ? 5 : 3 })
    }
  }

  private getBossTextureKey(): string {
    const ticket = TICKETS[this.currentTicketIndex]
    const bossId = ticket?.boss.bossId ?? ''
    if (bossId && this.textures.exists(bossId)) return bossId
    return 'enemy-rect'
  }

  private checkWaveCleared() {
    const alive = this.enemies.filter(s => s.sprite.active).length
    if (alive > 0 || this.cameraAdv) return

    this.cameraAdv = true
    const wave = WAVES[this.waveIndex]

    this.flashMessage('WAVE CLEAR!', '#00e5a0')

    this.tweens.add({
      targets:  this.cameras.main,
      scrollX:  wave.advanceX,
      duration: 1300,
      ease:     'Sine.easeInOut',
      onComplete: () => {
        this.leftBound = wave.advanceX
        this.enemies   = []          // purge dead slots

        if (this.waveIndex < WAVES.length - 1) {
          this.waveIndex++
          this.cameraAdv = false
          EventBus.emit('wave:start', { current: this.waveIndex + 1, total: WAVES.length })
          this.time.delayedCall(600, () => this.spawnWave())
        } else {
          this.endGame(true)
        }
      },
    })
  }

  private endGame(win: boolean) {
    if (this.gameFinished) return
    this.gameFinished = true
    this.time.delayedCall(win ? 400 : 0, () => {
      EventBus.emit('game:over', {
        win,
        floor:     this.currentTicketIndex + 1,
        character: this.characterId,
      })
    })
  }

  // ── Shadows ───────────────────────────────────────────────────────────────

  private drawShadows() {
    this.shadowGfx.clear()
    // Shadow at character feet (origin is 0.5,1.0 so sprite.y IS the feet)
    // Squash ellipse gets narrower when character is higher in the lane (perspective)
    const shadowScale = (y: number) => {
      const t = (y - LANE_TOP) / (LANE_BOTTOM - LANE_TOP)  // 0=top, 1=floor
      return 0.4 + t * 0.6   // 0.4 at top, 1.0 at floor
    }

    const ps = shadowScale(this.player.y)
    this.shadowGfx.fillStyle(0x000000, 0.55 * ps)
    this.shadowGfx.fillEllipse(this.player.x, this.player.y + 2, 62 * ps, 16 * ps)

    for (const slot of this.enemies) {
      if (!slot.sprite.active) continue
      const es = shadowScale(slot.sprite.y)
      this.shadowGfx.fillStyle(0x000000, 0.50 * es)
      this.shadowGfx.fillEllipse(slot.sprite.x, slot.sprite.y + 2, 50 * es, 13 * es)
    }
  }

  // ── Stats → React ────────────────────────────────────────────────────────

  private emitStats() {
    EventBus.emit('player:hp', { current: this.playerHp, max: this.playerMaxHp })
    EventBus.emit('player:sp', { current: this.playerSp, max: this.playerMaxSp })
  }

  // ── Flash message ─────────────────────────────────────────────────────────

  private flashMessage(text: string, color = '#ffffff') {
    // Screen-fixed (scrollFactor 0) so it always centres regardless of camera position
    const cx = this.scale.width  / 2
    const cy = this.scale.height * 0.40

    // Shadow pass (offset by 4px) for pixel-font depth
    const shadow = this.add.text(cx + 4, cy + 4, text, {
      fontSize:        '36px',
      fontFamily:      'monospace',
      color:           '#000000',
      fontStyle:       'bold',
    }).setOrigin(0.5).setDepth(79).setScrollFactor(0).setAlpha(0.6)

    // Main text
    const t = this.add.text(cx, cy, text, {
      fontSize:        '36px',
      fontFamily:      'monospace',
      color,
      fontStyle:       'bold',
      stroke:          '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(80).setScrollFactor(0)

    // Pop in from scale 0.6 → 1, then drift up and fade in 1200ms
    t.setScale(0.6)
    shadow.setScale(0.6)

    this.tweens.add({
      targets:  [t, shadow],
      scaleX:   1,
      scaleY:   1,
      duration: 160,
      ease:     'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets:  [t, shadow],
          y:        `+=${-55}`,
          alpha:    0,
          duration: 1200,
          delay:    180,
          ease:     'Quad.easeIn',
          onComplete: () => { t.destroy(); shadow.destroy() },
        })
      },
    })
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ENVIRONMENT BUILDERS
  // ─────────────────────────────────────────────────────────────────────────

  // ── OFERTA! ceiling banners ────────────────────────────────────────────────

  private buildBanners() {
    const LABELS  = ['OFERTA!', '2 UN R$9,99', 'LEVE+PAGUE-', 'OFERTA!', 'COMBO', 'OFERTA!']
    const COLORS  = [0x1a7a3a, 0x1a3a7a, 0x7a1a1a, 0x1a7a3a, 0x4a4a1a, 0x1a7a3a]
    const SPACING = 380   // px between banners in world space
    const START_X = 260

    LABELS.forEach((label, i) => {
      const bx     = START_X + i * SPACING
      const by     = 44                    // hang from y=44 (below ceiling strip)
      const bw     = 84
      const bh     = 30
      const col    = COLORS[i % COLORS.length]

      // Banner background (Phaser.GameObjects.Rectangle — NO physics)
      const bg = this.add.rectangle(bx, by, bw, bh, col)
        .setDepth(-2).setOrigin(0.5, 0)

      // White border
      const border = this.add.rectangle(bx, by, bw, bh)
        .setStrokeStyle(2, 0xffffff, 0.6)
        .setDepth(-2).setOrigin(0.5, 0).setFillStyle(0, 0)

      // Text label
      const txt = this.add.text(bx, by + bh / 2 + 2, label, {
        fontFamily: 'monospace',
        fontSize:   '9px',
        color:      '#ffffff',
        fontStyle:  'bold',
      }).setOrigin(0.5).setDepth(-1)

      // Hanging cord (thin vertical line graphics)
      const cord = this.add.graphics().setDepth(-3)
      cord.lineStyle(1, 0xaaaaaa, 0.5)
      cord.lineBetween(bx, 0, bx, by)

      // Gentle sway tween on all three objects together
      const swayAmt  = 0.04 + (i % 3) * 0.01   // slight variety
      const swayDur  = 1600 + (i % 4) * 300
      const swayDelay = i * 200

      for (const obj of [bg, border, txt]) {
        this.tweens.add({
          targets:  obj,
          angle:    swayAmt * (180 / Math.PI),   // convert rad→deg
          duration: swayDur,
          yoyo:     true,
          repeat:   -1,
          ease:     'Sine.easeInOut',
          delay:    swayDelay,
        })
      }
    })
  }

  private buildEnemyTexture() {
    if (this.textures.exists('enemy-rect')) return

    // 48×80 px pixel-art humanoid — head circle, body, arms, legs, pale eyes
    const W = 48, H = 80
    const g = this.add.graphics()

    // Neck shadow
    g.fillStyle(0x880000)
    g.fillRect(19, 20, 10, 4)

    // Body — torso rectangle
    g.fillStyle(0xaa1111)
    g.fillRect(10, 24, 28, 32)

    // Body shading (left edge darker)
    g.fillStyle(0x880e0e)
    g.fillRect(10, 24, 6, 32)

    // Belt line
    g.fillStyle(0x660000)
    g.fillRect(10, 48, 28, 4)

    // Head — circle approximated with overlapping rects (pixel art)
    g.fillStyle(0xcc2222)
    g.fillRect(15, 2,  18, 2)   // top cap
    g.fillRect(12, 4,  24, 14)  // main head block
    g.fillRect(14, 18, 20, 4)   // chin

    // Head highlight (top-left pixel art shading)
    g.fillStyle(0xdd3333)
    g.fillRect(13, 4, 10, 6)

    // Eyes — pale, 4×4 each, with dark pupil
    g.fillStyle(0xffcccc)
    g.fillRect(15, 9, 6, 5)
    g.fillRect(27, 9, 6, 5)
    g.fillStyle(0x220000)   // pupils
    g.fillRect(17, 10, 2, 3)
    g.fillRect(29, 10, 2, 3)

    // Left arm
    g.fillStyle(0xaa1111)
    g.fillRect(2,  24, 8, 22)   // upper
    g.fillRect(0,  46, 8, 12)   // forearm (angled out)
    g.fillStyle(0xcc8866)       // fist/hand
    g.fillRect(0,  56, 8, 6)

    // Right arm
    g.fillStyle(0xaa1111)
    g.fillRect(38, 24, 8, 22)
    g.fillRect(40, 46, 8, 12)
    g.fillStyle(0xcc8866)
    g.fillRect(40, 56, 8, 6)

    // Legs
    g.fillStyle(0x881111)
    g.fillRect(12, 56, 10, 20)  // left leg
    g.fillRect(26, 56, 10, 20)  // right leg

    // Boots
    g.fillStyle(0x440000)
    g.fillRect(10, 72, 14, 8)
    g.fillRect(24, 72, 14, 8)

    g.generateTexture('enemy-rect', W, H)
    g.destroy()

    try {
      this.textures.get('enemy-rect').setFilter(Phaser.Textures.FilterMode.NEAREST)
    } catch { /* ignore */ }
  }

  // ── Far layer: ASP green wall + gondola silhouettes ────────────────────────

  private buildFarLayer(screenW: number, screenH: number) {
    const TEX_W  = 640   // tiles horizontally
    const wallH  = LANE_TOP   // wall fills top of screen down to lane

    if (this.textures.exists('bg-asp-far')) this.textures.remove('bg-asp-far')
    const canvas = this.textures.createCanvas('bg-asp-far', TEX_W, screenH) as Phaser.Textures.CanvasTexture
    const c      = (canvas.getSourceImage() as HTMLCanvasElement).getContext('2d')!

    // ── Ceiling strip ─────────────────────────────────────────────────────
    c.fillStyle = '#0f1f14'
    c.fillRect(0, 0, TEX_W, wallH * 0.12)

    // Fluorescent tube lights
    for (let lx = 40; lx < TEX_W; lx += 120) {
      c.fillStyle = '#99ddaa'
      c.fillRect(lx, wallH * 0.04, 72, 6)
      c.fillStyle = 'rgba(100,220,120,0.06)'
      c.fillRect(lx - 10, 0, 92, wallH * 0.25)
    }

    // ── Wall: dark green ──────────────────────────────────────────────────
    c.fillStyle = '#1a4a2a'
    c.fillRect(0, wallH * 0.12, TEX_W, wallH * 0.88)

    // ASP logo band across mid-wall
    c.fillStyle = '#164022'
    c.fillRect(0, wallH * 0.30, TEX_W, wallH * 0.14)
    c.fillStyle = '#3a9a5a'
    c.font = 'bold 16px monospace'
    c.textAlign = 'center'
    for (let lx = 90; lx < TEX_W; lx += 200) {
      c.shadowColor = '#22ff66'
      c.shadowBlur  = 8
      c.fillText('ASP SUPER', lx, wallH * 0.30 + wallH * 0.14 * 0.70)
      c.shadowBlur  = 0
    }

    // ── Gondola back silhouettes ───────────────────────────────────────────
    // These are the tall shelf units seen far away
    const GONDOLA_W = 72
    const GONDOLA_H = wallH * 0.46
    const GONDOLA_Y = wallH - GONDOLA_H
    const SHELF_ROWS = 4

    for (let gx = 10; gx < TEX_W - 20; gx += GONDOLA_W + 16) {
      // Back panel (darker)
      c.fillStyle = '#0d2616'
      c.fillRect(gx, GONDOLA_Y, GONDOLA_W, GONDOLA_H)

      // Shelf boards
      for (let row = 0; row < SHELF_ROWS; row++) {
        const sy = GONDOLA_Y + row * (GONDOLA_H / SHELF_ROWS)
        c.fillStyle = '#1a3820'
        c.fillRect(gx, sy, GONDOLA_W, 4)

        // Tiny product dots on each shelf
        const PRODUCTS = ['#8B2020','#1a4a8B','#8B7A20','#2a6B2a','#6B2a6B','#8B4a1a']
        const SLOT_W = 9
        const slotCount = Math.floor(GONDOLA_W / SLOT_W)
        for (let p = 0; p < slotCount; p++) {
          c.fillStyle = PRODUCTS[(gx + p + row * 3) % PRODUCTS.length]
          c.fillRect(gx + p * SLOT_W + 1, sy + 5, SLOT_W - 2, GONDOLA_H / SHELF_ROWS - 10)
        }
      }
    }

    // ── Floor extension (below lane — dark) ───────────────────────────────
    c.fillStyle = '#0a0a12'
    c.fillRect(0, LANE_TOP, TEX_W, screenH - LANE_TOP)

    canvas.refresh()
    this.farBg = this.add.tileSprite(0, 0, screenW, screenH, 'bg-asp-far')
      .setOrigin(0).setScrollFactor(0).setDepth(-15)
  }

  // ── Mid layer: aisle gondolas + section labels + green stripe ─────────────

  private buildMidLayer(screenW: number, screenH: number) {
    const TEX_W  = 480
    const wallH  = LANE_TOP

    if (this.textures.exists('bg-asp-mid')) this.textures.remove('bg-asp-mid')
    const canvas = this.textures.createCanvas('bg-asp-mid', TEX_W, screenH) as Phaser.Textures.CanvasTexture
    const c      = (canvas.getSourceImage() as HTMLCanvasElement).getContext('2d')!

    // Transparent base — only paint what we need (rest lets far layer show)
    c.clearRect(0, 0, TEX_W, screenH)

    // ── Green mid-wall stripe ─────────────────────────────────────────────
    const STRIPE_Y = wallH * 0.55
    const STRIPE_H = 22
    c.fillStyle = '#2a6a3a'
    c.fillRect(0, STRIPE_Y, TEX_W, STRIPE_H)
    c.fillStyle = '#44aa66'
    c.fillRect(0, STRIPE_Y,      TEX_W, 3)    // top highlight
    c.fillRect(0, STRIPE_Y + STRIPE_H - 2, TEX_W, 2)  // bottom shadow

    // Section labels on the stripe — supermarket departments
    const LABELS = ['FLV', 'PADARIA', 'FRIOS', 'AÇOUGUE', 'BEBIDAS', 'LIMPEZA']
    c.fillStyle = '#d0f0d8'
    c.font = 'bold 11px monospace'
    c.textAlign = 'center'
    const LABEL_SPACING = TEX_W / LABELS.length
    for (let i = 0; i < LABELS.length; i++) {
      c.fillText(LABELS[i], i * LABEL_SPACING + LABEL_SPACING / 2, STRIPE_Y + STRIPE_H * 0.68)
    }

    // ── Foreground gondola aisles (taller, closer) ─────────────────────────
    const AISLE_W = 80
    const AISLE_H = wallH * 0.40
    const AISLE_Y = LANE_TOP - AISLE_H

    // Only paint 2 gondolas per tile (they'll repeat via tileSprite)
    const aisle_positions = [20, 240]
    const SHELF_ROWS = 3
    const PROD_COLORS = ['#9B2020','#2a5a9B','#9B8B20','#2a7B2a','#7B2a7B','#9B5a1a']

    for (const ax of aisle_positions) {
      // 3D side face
      c.fillStyle = '#1a2e1a'
      c.beginPath()
      c.moveTo(ax + AISLE_W, AISLE_Y)
      c.lineTo(ax + AISLE_W + 14, AISLE_Y - 10)
      c.lineTo(ax + AISLE_W + 14, AISLE_Y + AISLE_H - 10)
      c.lineTo(ax + AISLE_W,      AISLE_Y + AISLE_H)
      c.fill()

      // 3D top face
      c.fillStyle = '#2a4a2a'
      c.beginPath()
      c.moveTo(ax,              AISLE_Y)
      c.lineTo(ax + 14,         AISLE_Y - 10)
      c.lineTo(ax + AISLE_W + 14, AISLE_Y - 10)
      c.lineTo(ax + AISLE_W,    AISLE_Y)
      c.fill()

      // Front face
      c.fillStyle = '#1e3822'
      c.fillRect(ax, AISLE_Y, AISLE_W, AISLE_H)

      // Drop shadow at base
      c.fillStyle = 'rgba(0,0,0,0.4)'
      c.fillRect(ax + 4, AISLE_Y + AISLE_H, AISLE_W + 10, 18)

      // Shelf boards + products
      for (let row = 0; row < SHELF_ROWS; row++) {
        const sy       = AISLE_Y + row * (AISLE_H / SHELF_ROWS)
        const rowH     = AISLE_H / SHELF_ROWS

        // Board
        c.fillStyle = '#3a5a3a'
        c.fillRect(ax - 2, sy + rowH - 6, AISLE_W + 4, 6)

        // Products
        const SLOT_W    = 14
        const slotCount = Math.floor(AISLE_W / SLOT_W)
        for (let p = 0; p < slotCount; p++) {
          const col = PROD_COLORS[(ax + p + row * 2) % PROD_COLORS.length]
          c.fillStyle = col
          const px = ax + 2 + p * SLOT_W
          const ph = rowH - 14
          c.fillRect(px, sy + 4, SLOT_W - 2, ph)
          // Highlight
          c.fillStyle = 'rgba(255,255,255,0.12)'
          c.fillRect(px + 1, sy + 5, 3, ph - 2)
          // 3D side
          c.fillStyle = 'rgba(0,0,0,0.25)'
          c.fillRect(px + SLOT_W - 3, sy + 4, 3, ph)
        }
      }
    }

    canvas.refresh()
    this.midBg = this.add.tileSprite(0, 0, screenW, screenH, 'bg-asp-mid')
      .setOrigin(0).setScrollFactor(0).setDepth(-10)
  }

  // ── Floor: granilite texture + bright baseline ─────────────────────────────

  private buildFloor(screenW: number, screenH: number) {
    // ── Granilite texture tile ─────────────────────────────────────────────
    const TILE = 64
    if (!this.textures.exists('floor-tile')) {
      const g = this.add.graphics()

      // Base grey
      g.fillStyle(0xb8b8b0)
      g.fillRect(0, 0, TILE, TILE)

      // Aggregate speckles (granilite = polished concrete with mineral flecks)
      const speckles = [
        { c: 0xa8a89e, r: [4,8,12,16,28,36,44,52,60] },
        { c: 0xd0d0c8, r: [2,10,22,38,50,62] },
        { c: 0x888880, r: [6,18,30,42,54] },
      ]
      for (const { c, r } of speckles) {
        g.fillStyle(c)
        for (const x of r) {
          for (const y of r) {
            if ((x * y + x + y) % 7 < 3) g.fillRect(x, y, 2, 2)
          }
        }
      }

      // Grid lines (grout between tiles)
      g.lineStyle(1, 0x9090888, 0.35)
      g.lineBetween(0, 0, TILE, 0)
      g.lineBetween(0, 0, 0, TILE)

      g.generateTexture('floor-tile', TILE, TILE)
      g.destroy()
      // Apply NEAREST to keep it crisp
      try {
        this.textures.get('floor-tile')
          .setFilter(Phaser.Textures.FilterMode.NEAREST)
      } catch { /* ignore */ }
    }

    // Tiled floor covering the lane + a bit below
    const FLOOR_H = screenH - LANE_TOP + 40
    const floorTile = this.add.tileSprite(0, LANE_TOP - 8, screenW, FLOOR_H, 'floor-tile')
      .setOrigin(0).setScrollFactor(0).setDepth(-8)

    // Update tilePositionX in sync with camera — done from update() via a stored ref
    // We piggyback on the midBg update: store so update() can scroll it too
    // (stored as a local variable here; we handle it in update via the tileSprite's name)
    floorTile.setName('floor-tile-sprite')

    // ── Depth gradient over lane — suggests 3D perspective ────────────────
    const gfx = this.add.graphics().setScrollFactor(0).setDepth(-7)
    for (let i = 0; i < 14; i++) {
      const y     = LANE_TOP - 8 + i * 8
      const alpha = 0.0 + i * 0.014
      gfx.fillStyle(0x000000, alpha)
      gfx.fillRect(0, y, screenW, 8)
    }

    // ── Bright floor baseline (ground contact line) ────────────────────────
    const base = this.add.graphics().setScrollFactor(0).setDepth(-6)
    base.fillStyle(0xffffff, 0.60)
    base.fillRect(0, LANE_TOP - 1, screenW, 2)
    base.fillStyle(0xffffff, 0.08)
    base.fillRect(0, LANE_TOP + 1, screenW, 10)

    // ── Dark underfloor strip (below the action area) ──────────────────────
    this.add.rectangle(0, LANE_BOTTOM + 2, WORLD_W, screenH - LANE_BOTTOM, 0x050508)
      .setOrigin(0).setDepth(-5)

    // Store floor tile for parallax update in update()
    ;(this as any)._floorTile = floorTile
  }
}
