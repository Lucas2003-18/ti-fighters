import Phaser from 'phaser'
import { PlayerEntity } from '../entities/PlayerEntity'
import { BossEntity } from '../entities/BossEntity'
import { EventBus } from '../EventBus'
import { getProject } from '../../data/projects'

export interface DungeonSceneData {
  characterId: string
  projectId:   string
  stageIndex:  number
}

export class DungeonScene extends Phaser.Scene {
  private player!:  PlayerEntity
  private boss!:    BossEntity
  private ground!:  Phaser.Physics.Arcade.StaticGroup
  
  private characterId = 'lucas'
  private projectId   = ''
  private stageIndex  = 0
  
  private combatActive = false
  private gameFinished = false

  constructor() {
    super('DungeonScene')
  }

  init(data: DungeonSceneData) {
    this.characterId = data.characterId || 'lucas'
    this.projectId   = data.projectId
    this.stageIndex  = data.stageIndex || 0
    this.combatActive = false
    this.gameFinished = false
  }

  create() {
    const { width, height } = this.scale
    const worldW = width * 1.5
    const floorY = height - 80

    const project = getProject(this.projectId)
    const stage = project?.stages ? project.stages[this.stageIndex] : null

    // ── Environment with "Matrix/Cyber" Filter ──────────────────────────────
    // Base color darker
    this.add.rectangle(0, 0, worldW, height, 0x051505).setOrigin(0)
    
    // Add a grid overlay
    this.add.grid(worldW/2, height/2, worldW, height, 32, 32, 0x00ff00, 0.05, 0x00ff00, 0.1)
    
    // Floor
    this.ground = this.physics.add.staticGroup()
    const floorRect = this.add.rectangle(worldW / 2, floorY + 20, worldW, 40, 0x112211)
    this.physics.add.existing(floorRect, true)
    this.ground.add(floorRect)

    // Player
    this.player = new PlayerEntity(this, 100, floorY - 64, this.characterId)
    this.physics.add.collider(this.player, this.ground)
    this.player.setTint(0x88ff88) // Cyber tint

    // Boss (Stage Goal)
    const bossId = stage?.bossId || 'joao_gomes'
    this.boss = new BossEntity(this, width * 1.2, floorY - 64, bossId)
    this.physics.add.collider(this.boss, this.ground)
    this.boss.setTint(0x00ff00)

    // Camera
    this.cameras.main.setBounds(0, 0, worldW, height)
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1)

    // UI Overlay for Stage
    this.showStageIntro(stage?.name || 'Iniciando Projeto...', stage?.description || '')

    // Controls
    this.input.keyboard?.on('keydown-Z', () => {
      if (!this.combatActive) this.startStage()
    })

    EventBus.emit('scene:change', { scene: 'DungeonScene' })
  }

  private showStageIntro(title: string, sub: string) {
    const { width, height } = this.scale
    const t = this.add.text(width / 2, height / 2, `ESTÁGIO: ${title.toUpperCase()}`, {
      fontFamily: 'monospace', fontSize: '20px', color: '#00ff00', fontStyle: 'bold'
    }).setOrigin(0.5).setScrollFactor(0)
    
    const s = this.add.text(width / 2, height / 2 + 30, sub, {
      fontFamily: 'monospace', fontSize: '10px', color: '#008800'
    }).setOrigin(0.5).setScrollFactor(0)

    this.tweens.add({
      targets: [t, s], alpha: 0, delay: 2000, duration: 500,
      onComplete: () => { t.destroy(); s.destroy(); this.startStage() }
    })
  }

  private startStage() {
    this.combatActive = true
    this.boss.startCombat()
  }

  update() {
    if (!this.combatActive || this.gameFinished) return
    
    this.player.update(this.time.now)

    // Basic Combat Logic (simplified for now, reusing BossScene patterns)
    // In a real implementation, players would move and attack here.
    // For brevity, I'll allow the player to attack with Z.
    
    const cursors = this.input.keyboard!.createCursorKeys()
    if (cursors.left.isDown)        this.player.move('left')
    else if (cursors.right.isDown)  this.player.move('right')
    else                            this.player.move('none')
    
    if (Phaser.Input.Keyboard.JustDown(cursors.up)) this.player.jump()
    
    if (Phaser.Input.Keyboard.JustDown(this.input.keyboard!.addKey('Z'))) {
      const dmg = this.player.attack()
      if (dmg > 0) {
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.boss.x, this.boss.y)
        if (dist < 100) this.boss.takeDamage(dmg)
      }
    }

    if (this.boss.defeated) this.finishStage(true)
    if (this.player.isDead()) this.finishStage(false)
  }

  private finishStage(win: boolean) {
    if (this.gameFinished) return
    this.gameFinished = true

    if (win) {
      // Save progress if there are more stages
      const project = getProject(this.projectId)
      if (project && project.stages) {
        const nextStage = this.stageIndex + 1
        if (nextStage < project.stages.length) {
          localStorage.setItem(`project_progress_${this.projectId}`, nextStage.toString())
        } else {
          // Project complete - you can mark as finished or just keep last stage
          localStorage.setItem(`project_progress_${this.projectId}`, nextStage.toString())
        }
      }

      const stage = project?.stages?.[this.stageIndex]
      const nextStage = this.stageIndex + 1

      this.time.delayedCall(1500, () => {
        EventBus.emit('mission:complete', {
          title: `PROJETO: ${project?.name || 'Sistema'}`,
          xp: stage?.rewardXP || 100,
          characterId: this.characterId,
          nextStage: (project?.stages && nextStage < project.stages.length) 
            ? project.stages[nextStage].name 
            : undefined
        })
      })
    } else {
      EventBus.emit('game:over', {
        win: false,
        floor: this.stageIndex + 1,
        character: this.characterId
      })
    }
  }
}
