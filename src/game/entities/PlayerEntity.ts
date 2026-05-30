import Phaser from 'phaser'
import { Character, getCharacter } from '../../data/characters'
import { EventBus } from '../EventBus'
import type { AnimationState } from '../systems/AnimationSystem'

export class PlayerEntity extends Phaser.Physics.Arcade.Sprite {
  private characterData: Character
  private currentHp:    number
  private currentSp:    number
  private isAttacking   = false
  private isHurt        = false
  private skillCooldown = false
  private comboCount    = 0
  private comboTimer?:  Phaser.Time.TimerEvent
  private immuneUsed    = false
  private aura?:        Phaser.GameObjects.Graphics
  private lastHitAt     = 0
  private defending     = false
  private currentAnim:  AnimationState = 'idle'
  
  // ── Z-Axis (Jump) Simulation ──────────────────────────────────────────────
  public zPosition: number = 0
  private vz: number = 0

  constructor(scene: Phaser.Scene, x: number, y: number, characterId: string) {
    const char = getCharacter(characterId)
    if (!char) throw new Error(`Character "${characterId}" not found`)

    super(scene, x, y, characterId)
    this.characterData = char
    this.currentHp     = char.stats.hp
    this.currentSp     = char.stats.sp

    scene.add.existing(this)
    scene.physics.add.existing(this)

    // Beat em up: no gravity — player moves on a 2D plane (X + Y lane)
    const body = this.body as Phaser.Physics.Arcade.Body
    body.setAllowGravity(false)
    body.setDragX(800)   // friction so player stops when key released

    this.setCollideWorldBounds(true)
    // Physics hitbox — proportional to the displayed sprite (scale applied in scene)
    this.setSize(50, 80)

    this.playAnim('idle')
    this.emitStats()

    if (this.characterData.id === 'elton') this.createEltonAura()
  }

  // ── Getters ───────────────────────────────────────────────────────────────

  get hp()    { return this.currentHp }
  get sp()    { return this.currentSp }
  get maxHp() { return this.characterData.stats.hp }
  get maxSp() { return this.characterData.stats.sp }
  get stats() { return this.characterData.stats }
  get charId()    { return this.characterData.id }
  get charColor() { return this.characterData.color }

  // ── Movement ──────────────────────────────────────────────────────────────

  /**
   * True Beat 'em up jump: manipulates visual origin (Z-axis) 
   * while keeping the physical hitbox and shadow deeply grounded on Y.
   */
  jump() {
    if (this.zPosition >= 0) {
      this.vz = -550
    }
  }

  move(direction: 'left' | 'right' | 'none') {
    if (this.isAttacking || this.isHurt) return

    const spd = this.characterData.stats.spd * 2

    if (direction === 'left') {
      this.setVelocityX(-spd)
      this.setFlipX(true)
      this.playAnim('walk')
    } else if (direction === 'right') {
      this.setVelocityX(spd)
      this.setFlipX(false)
      this.playAnim('walk')
    } else {
      this.setVelocityX(0)
      this.playAnim('idle')
    }
  }

  /**
   * Move along the depth lane (Y axis, beat em up style).
   * Caller is responsible for clamping Y to lane bounds after calling this.
   */
  moveY(direction: 'up' | 'down' | 'none') {
    if (this.isAttacking || this.isHurt) return

    const spd = Math.round(this.characterData.stats.spd * 1.4)

    if (direction === 'up') {
      this.setVelocityY(-spd)
    } else if (direction === 'down') {
      this.setVelocityY(spd)
    } else {
      this.setVelocityY(0)
    }
  }

  // ── Combat ────────────────────────────────────────────────────────────────

  attack(): number {
    if (this.isAttacking || this.isHurt) return 0

    this.isAttacking = true
    const prevCombo  = this.comboCount
    this.comboCount  = (this.comboCount + 1) % 3

    const baseDmg = this.characterData.stats.atk
    const variance = Math.floor(Math.random() * 6) - 2

    // Lucas passive: 3rd hit always critical
    const isCrit = this.characterData.id === 'lucas' && prevCombo === 2
    this.playAnim(prevCombo === 2 ? 'attack-kick' : 'attack-punch')

    let dmg = baseDmg + variance
    if (isCrit) dmg = Math.floor(dmg * 2)

    // Miguel passive: 20% chance of double hit
    if (this.characterData.id === 'miguel' && Math.random() < 0.2) dmg *= 2

    this.scene.time.delayedCall(200, () => { this.isAttacking = false })

    this.comboTimer?.remove()
    this.comboTimer = this.scene.time.delayedCall(800, () => { this.comboCount = 0 })

    return dmg
  }

  useSkill(): { dmg: number; type: string } | null {
    const skill = this.characterData.skill
    if (this.skillCooldown || this.currentSp < skill.spCost) return null

    this.currentSp    -= skill.spCost
    this.skillCooldown = true
    this.playAnim('attack-punch')

    this.scene.time.delayedCall(skill.cooldown, () => { this.skillCooldown = false })

    let dmg = 0

    switch (skill.type) {
      case 'damage':
        dmg = Math.floor(this.characterData.stats.atk * 1.8)
        break
      case 'wildcard': {
        dmg = Math.random() >= 0.45
          ? Math.floor(this.characterData.stats.atk * 3)
          : -1  // self-stun signal
        break
      }
      case 'heal':
        this.heal(35)
        dmg = Math.floor(this.characterData.stats.atk * 1.2)
        break
      case 'defense':
        dmg = Math.floor(this.characterData.stats.atk * 0.5)
        break
      case 'buff':
        dmg = Math.floor(this.characterData.stats.atk * 1.0)
        break
      default:
        dmg = Math.floor(this.characterData.stats.atk * 1.5)
    }

    this.emitStats()
    return { dmg, type: skill.type }
  }

  takeDamage(amount: number): number {
    if (this.isHurt) return 0

    // Carlos passive: immune to first critical hit per stage
    if (this.characterData.id === 'carlos' && !this.immuneUsed) {
      if (amount >= Math.floor(this.maxHp * 0.3)) {
        this.immuneUsed = true
        this.showImmune()
        return 0
      }
    }

    let finalDmg = Math.max(1, amount - Math.floor(this.characterData.stats.def / 2))
    if (this.characterData.id === 'elton') finalDmg = Math.floor(finalDmg * 0.7)
    if (this.defending) finalDmg = Math.floor(finalDmg * 0.5)

    this.currentHp = Math.max(0, this.currentHp - finalDmg)
    this.isHurt    = true
    this.lastHitAt = this.scene.time.now

    this.playAnim('hurt')
    this.setTint(0xff4444)
    this.scene.time.delayedCall(300, () => {
      this.clearTint()
      this.isHurt = false
    })

    this.emitStats()
    return finalDmg
  }

  playVictory() { this.playAnim('victory') }

  heal(amount: number) {
    this.currentHp = Math.min(this.maxHp, this.currentHp + amount)
    this.emitStats()
  }

  recoverSp(amount: number) {
    this.currentSp = Math.min(this.maxSp, this.currentSp + amount)
    this.emitStats()
  }

  setDefending(value: boolean) { this.defending = value }

  isDead() { return this.currentHp <= 0 }

  // ── Frame update ──────────────────────────────────────────────────────────

  update(time: number, delta = 0) {
    // Process Z-axis physics
    if (this.zPosition < 0 || this.vz < 0) {
       this.zPosition += (this.vz * delta) / 1000
       this.vz += (1200 * delta) / 1000 // Fake gravity
       
       if (this.zPosition >= 0) {
         this.zPosition = 0
         this.vz = 0
       }
       // Visually lift the texture up while leaving hitbox grounded!
       this.displayOriginY = (this.height * 0.5) - this.zPosition
    }

    if (this.aura) {
      this.aura.setPosition(this.x, this.y)
      this.aura.alpha = 0.4 + Math.sin(time / 300) * 0.2
    }

    // Robert passive: regen if not hit for 8s
    if (this.characterData.id === 'robert' && time - this.lastHitAt > 8000) {
      if (this.currentHp < this.maxHp && time % 2000 < 20) this.heal(1)
    }

    if (this.characterData.id === 'johnny' && time % 1000 < 20) {
      EventBus.emit('player:passive-analyze')
    }
  }

  // ── Internals ─────────────────────────────────────────────────────────────

  private playAnim(state: AnimationState) {
    if (this.currentAnim === state && this.anims.isPlaying) return
    const key = `${this.characterData.id}-${state}`
    if (!this.scene.anims.exists(key)) return
    this.currentAnim = state
    this.anims.play(key, true)
  }

  private showImmune() {
    const text = this.scene.add.text(this.x, this.y - 40, 'IMUNE!', {
      fontSize: '12px', fontFamily: 'monospace', color: '#ffd600', fontStyle: 'bold',
    }).setOrigin(0.5)
    this.scene.tweens.add({ targets: text, y: this.y - 80, alpha: 0, duration: 900,
      onComplete: () => text.destroy() })
  }

  private emitStats() {
    EventBus.emit('player:hp', { current: this.currentHp, max: this.maxHp })
    EventBus.emit('player:sp', { current: this.currentSp, max: this.maxSp })
  }

  private createEltonAura() {
    this.aura = this.scene.add.graphics()
    this.aura.fillStyle(0x0088ff, 1)
    this.aura.fillCircle(0, 0, 40)
    this.aura.setDepth(this.depth - 1)
    this.aura.setBlendMode(Phaser.BlendModes.ADD)
  }
}
