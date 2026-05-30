import Phaser from 'phaser'
import { AnimationSystem } from '../systems/AnimationSystem'

export class PlayerHubEntity extends Phaser.Physics.Arcade.Sprite {
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null
  private wasd: any = null
  private characterId: string

  constructor(scene: Phaser.Scene, x: number, y: number, characterId: string) {
    super(scene, x, y, characterId)

    this.characterId = characterId
    
    // Add to scene
    scene.add.existing(this)
    scene.physics.add.existing(this)

    // Physics setup
    this.setCollideWorldBounds(true)
    // Source sprite: 128×168 → scale 0.38 → display ≈49×64px (top-down hub size)
    this.setScale(0.38)
    this.setBodySize(24, 16) // Smaller hit box for better movement around tables
    this.setOffset(12, 32)
    
    // Controls
    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys()
      this.wasd = scene.input.keyboard.addKeys('W,A,S,D')
    }

    // Initial animation
    this.play(`${this.characterId}-idle`)
  }

  update() {
    if (!this.body) return

    const speed = 320
    let velocityX = 0
    let velocityY = 0

    // Horizontal movement
    if (this.cursors?.left.isDown || this.wasd?.A.isDown) {
      velocityX = -speed
      this.setFlipX(true)
    } else if (this.cursors?.right.isDown || this.wasd?.D.isDown) {
      velocityX = speed
      this.setFlipX(false)
    }

    // Vertical movement
    if (this.cursors?.up.isDown || this.wasd?.W.isDown) {
      velocityY = -speed
    } else if (this.cursors?.down.isDown || this.wasd?.S.isDown) {
      velocityY = speed
    }

    // Normalize diagonal speed
    if (velocityX !== 0 && velocityY !== 0) {
      velocityX *= 0.707
      velocityY *= 0.707
    }

    this.setVelocity(velocityX, velocityY)

    // Animations
    if (velocityX !== 0 || velocityY !== 0) {
      AnimationSystem.play(this, this.characterId, 'walk')
    } else {
      AnimationSystem.play(this, this.characterId, 'idle')
    }
  }
}
