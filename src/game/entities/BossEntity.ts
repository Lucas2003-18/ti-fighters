import Phaser from 'phaser'
import { BossCharacter, getBoss } from '../../data/characters'
import { EventBus } from '../EventBus'
import type { BossAnimState } from '../systems/AnimationSystem'

// What the AI decided to do this frame
export interface BossAIResult {
  attacked:   boolean
  usedSkill:  boolean
  attackDmg:  number
}

export type BossPhase = 'waiting' | 'combat' | 'rage' | 'defeat'

export class BossEntity extends Phaser.Physics.Arcade.Sprite {
  readonly bossData: BossCharacter
  private currentHp:    number
  private isHurt        = false
  private skillCooldown = false
  private phase: BossPhase = 'waiting'
  private currentAnim: BossAnimState = 'idle'
  private lastAttackAt  = 0
  private lastSkillAt   = 0

  // João Gomes "Fecha o Caixa" = 10s cooldown
  // Generic fallback cooldowns (ms)
  private readonly SKILL_COOLDOWN_MS = 10_000
  private readonly NORMAL_ATK_MS     = 1_600
  private readonly RAGE_ATK_MS       = 900
  private statsMultiplier            = 1.0

  constructor(scene: Phaser.Scene, x: number, y: number, bossId: string) {
    const boss = getBoss(bossId)
    if (!boss) throw new Error(`Boss "${bossId}" not found in BOSSES array`)

    super(scene, x, y, bossId)
    this.bossData  = boss
    this.currentHp = boss.stats.hp

    scene.add.existing(this)
    scene.physics.add.existing(this)

    this.setCollideWorldBounds(true)
    const body = this.body as Phaser.Physics.Arcade.Body
    body.setAllowGravity(false)
    this.setScale(1.5)         // bosses are 1.5× player size
    this.setSize(44, 56)       // hitbox (within 64px frame)

    this.playAnim('idle')
    this.emitHp()
  }

  // ── Getters ───────────────────────────────────────────────────────────────

  get hp()       { return this.currentHp }
  get bossId()   { return this.bossData.id }
  get phase_()   { return this.phase }
  get defeated() { return this.phase === 'defeat' }

  setStatsMultiplier(multiplier: number) {
    this.statsMultiplier = multiplier
    this.currentHp = Math.round(this.bossData.stats.hp * multiplier)
    this.emitHp()
  }

  get maxHp() { return Math.round(this.bossData.stats.hp * this.statsMultiplier) }

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  /** Call after the TicketCard is dismissed to start the fight. */
  startCombat() {
    this.phase = 'combat'
  }

  // ── AI — called every frame from BossScene.update() ───────────────────────

  updateAI(playerX: number, playerY: number, now: number): BossAIResult {
    const result: BossAIResult = { attacked: false, usedSkill: false, attackDmg: 0 }
    if (this.phase === 'waiting' || this.phase === 'defeat' || this.isHurt) return result

    // Phase transition: rage below 25% HP
    if (this.phase === 'combat' && this.currentHp <= this.bossData.stats.hp * 0.25) {
      this.enterRage()
    }

    const dirX = playerX > this.x ? 1 : -1
    const dirY = playerY > this.y ? 1 : -1
    const distX = Math.abs(this.x - playerX)
    const distY = Math.abs(this.y - playerY)
    
    const isRage       = this.phase === 'rage'
    const atkCooldown  = isRage ? this.RAGE_ATK_MS : this.NORMAL_ATK_MS
    const speed        = isRage ? 95 : 60

    // ── Movement ────────────────────────────────────────────────────────────

    if (distX > 88 || distY > 30) {
      if (distX > 88) this.setVelocityX(dirX * speed)
      else this.setVelocityX(0)
      
      if (distY > 30) this.setVelocityY(dirY * speed * 0.7)
      else this.setVelocityY(0)
    } else {
      this.setVelocityX(0)
      this.setVelocityY(0)

      // ── Melee attack ──────────────────────────────────────────────────────
      if (now - this.lastAttackAt > atkCooldown) {
        this.lastAttackAt = now
        result.attacked  = true
        result.attackDmg = this.calcDmg()
        this.playAttackAnim()
      }
    }

    // ── Skill (can trigger at any range) ─────────────────────────────────────
    if (!this.skillCooldown && now - this.lastSkillAt > this.SKILL_COOLDOWN_MS && distX < 400) {
      this.lastSkillAt   = now
      this.skillCooldown = true
      result.usedSkill   = true
      this.playAttackAnim()

      this.scene.time.delayedCall(this.SKILL_COOLDOWN_MS, () => {
        this.skillCooldown = false
      })
    }

    this.setFlipX(dirX < 0)
    return result
  }

  // ── Damage ────────────────────────────────────────────────────────────────

  takeDamage(amount: number): number {
    if (this.isHurt || this.phase === 'defeat') return 0

    const finalDmg = Math.max(1, amount - Math.floor(this.bossData.stats.def / 3))
    this.currentHp = Math.max(0, this.currentHp - finalDmg)
    this.isHurt    = true

    this.playAnim('hurt')
    this.setTint(this.phase === 'rage' ? 0xff6600 : 0xff4444)

    this.scene.time.delayedCall(380, () => {
      if (!this.active) return
      this.clearTint()
      this.isHurt = false
      if (this.currentHp <= 0) {
        this.playDefeat()
      } else {
        this.playAnim('idle')
      }
    })

    this.emitHp()
    return finalDmg
  }

  // ── Assistance Trigger Check ──────────────────────────────────────────────
  checkAssistanceTrigger(): boolean {
    // Triggers at 50% HP
    return this.currentHp <= this.maxHp * 0.5
  }

  // ── Visuals ───────────────────────────────────────────────────────────────

  /** Show boss quote as floating text above the boss. */
  showQuote() {
    const lines = this.bossData.quote.split(' — ')
    const text  = lines[0] ?? this.bossData.quote

    const bubble = this.scene.add.text(this.x, this.y - 90, text, {
      fontSize:   '10px',
      fontFamily: 'monospace',
      color:      '#ffffff',
      backgroundColor: '#1a1a2e',
      padding:    { x: 8, y: 5 },
      wordWrap:   { width: 260 },
      align:      'center',
    }).setOrigin(0.5).setDepth(10)

    this.scene.tweens.add({
      targets:  bubble,
      y:        bubble.y - 20,
      alpha:    0,
      duration: 3500,
      delay:    1500,
      onComplete: () => bubble.destroy(),
    })
  }

  // ── Internals ─────────────────────────────────────────────────────────────

  private enterRage() {
    this.phase = 'rage'
    // Flash effect
    this.scene.tweens.add({
      targets: this, alpha: 0.3, duration: 80, yoyo: true, repeat: 5,
      onComplete: () => { if (this.active) this.setAlpha(1) },
    })
    // Rage tint pulse
    this.setTint(0xff4400)
    this.scene.time.delayedCall(600, () => {
      if (this.active) this.clearTint()
    })
  }

  private playAttackAnim() {
    this.playAnim('attack')
    this.scene.time.delayedCall(400, () => {
      if (this.active && !this.isHurt) this.playAnim('idle')
    })
  }

  private playDefeat() {
    this.phase = 'defeat'
    this.setVelocityX(0)
    if (this.body) this.body.enable = false
    this.playAnim('defeat')
    this.clearTint()
  }

  private playAnim(state: BossAnimState) {
    if (this.currentAnim === state && this.anims.isPlaying) return
    const key = `${this.bossData.id}-${state}`
    if (!this.scene.anims.exists(key)) return
    this.currentAnim = state
    this.anims.play(key, true)
  }

  private calcDmg(): number {
    const base = this.bossData.stats.atk * this.statsMultiplier
    return Math.round(base + Math.floor(Math.random() * 6) - 2)
  }

  private emitHp() {
    EventBus.emit('boss:hp', { current: this.currentHp, max: this.maxHp })
  }
}
