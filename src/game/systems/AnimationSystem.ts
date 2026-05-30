import Phaser from 'phaser'

// ── Player animations ─────────────────────────────────────────────────────

export type AnimationState =
  | 'idle'
  | 'walk'
  | 'attack-punch'
  | 'attack-kick'
  | 'hurt'
  | 'victory'

export const ANIM_FRAME: Record<AnimationState, number> = {
  'idle':          0,
  'walk':          1,
  'attack-punch':  2,
  'attack-kick':   3,
  'hurt':          4,
  'victory':       5,
}

const ANIM_CFG: Record<AnimationState, { frameRate: number; repeat: number }> = {
  'idle':         { frameRate: 4,  repeat: -1 },
  'walk':         { frameRate: 8,  repeat: -1 },
  'attack-punch': { frameRate: 12, repeat: 0  },
  'attack-kick':  { frameRate: 12, repeat: 0  },
  'hurt':         { frameRate: 8,  repeat: 0  },
  'victory':      { frameRate: 6,  repeat: 0  },
}

// ── Boss animations ───────────────────────────────────────────────────────

export type BossAnimState = 'idle' | 'attack' | 'hurt' | 'defeat'

const BOSS_FRAME: Record<BossAnimState, number> = {
  idle:    0,
  attack:  1,
  hurt:    2,
  defeat:  3,
}

const BOSS_CFG: Record<BossAnimState, { frameRate: number; repeat: number }> = {
  idle:    { frameRate: 3,  repeat: -1 },
  attack:  { frameRate: 10, repeat: 0  },
  hurt:    { frameRate: 8,  repeat: 0  },
  defeat:  { frameRate: 4,  repeat: 0  },
}

// ── Registration ──────────────────────────────────────────────────────────

const PLAYER_IDS = ['lucas', 'elton', 'robert', 'miguel', 'marcelo', 'carlos', 'johnny']
const ENEMY_IDS  = ['enemy-basic', 'enemy-boss']

export class AnimationSystem {
  /**
   * Register all player + enemy animations.
   * Call once in BootScene.create() after assets are loaded.
   */
  static registerAll(scene: Phaser.Scene) {
    for (const id of [...PLAYER_IDS, ...ENEMY_IDS]) {
      AnimationSystem.registerFor(scene, id)
    }
  }

  /** Register the 6 player animation states for a single sprite key. */
  static registerFor(scene: Phaser.Scene, id: string) {
    const states: AnimationState[] = [
      'idle', 'walk', 'attack-punch', 'attack-kick', 'hurt', 'victory',
    ]
    for (const state of states) {
      const key = `${id}-${state}`
      if (scene.anims.exists(key)) continue
      
      // Safety check: Don't try to animate non-existent textures
      if (!scene.textures.exists(id)) continue

      scene.anims.create({
        key,
        frames:    [{ key: id, frame: ANIM_FRAME[state] }],
        frameRate: ANIM_CFG[state].frameRate,
        repeat:    ANIM_CFG[state].repeat,
      })
    }
  }

  /**
   * Register the 4 boss animation states for a boss sprite key.
   * Boss spritesheets are 4-frame 64×64px.
   */
  static registerBossFor(scene: Phaser.Scene, id: string) {
    const states: BossAnimState[] = ['idle', 'attack', 'hurt', 'defeat']
    for (const state of states) {
      const key = `${id}-${state}`
      if (scene.anims.exists(key)) continue

      if (!scene.textures.exists(id)) continue

      scene.anims.create({
        key,
        frames:    [{ key: id, frame: BOSS_FRAME[state] }],
        frameRate: BOSS_CFG[state].frameRate,
        repeat:    BOSS_CFG[state].repeat,
      })
    }
  }

  // ── Runtime helpers ───────────────────────────────────────────────────────

  /**
   * Play an animation, skipping if already playing the same one.
   * Optional onComplete fires when a non-looping anim finishes.
   */
  static play(
    sprite: Phaser.GameObjects.Sprite | Phaser.Physics.Arcade.Sprite,
    id: string,
    state: AnimationState | BossAnimState,
    onComplete?: () => void,
  ) {
    const key = `${id}-${state}`
    if (sprite.anims.currentAnim?.key === key && sprite.anims.isPlaying) return
    if (onComplete) sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, onComplete)
    sprite.anims.play(key, true)
  }

  /**
   * After the current non-looping animation finishes, transition to `toState`.
   * For looping animations (idle/walk), switches immediately.
   */
  static transition(
    sprite: Phaser.GameObjects.Sprite | Phaser.Physics.Arcade.Sprite,
    id: string,
    toState: AnimationState,
  ) {
    const cur = sprite.anims.currentAnim
    const blocking = ['attack-punch', 'attack-kick', 'hurt']
    if (cur && blocking.some(s => cur.key === `${id}-${s}`) && sprite.anims.isPlaying) {
      sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        AnimationSystem.play(sprite, id, toState)
      })
    } else {
      AnimationSystem.play(sprite, id, toState)
    }
  }
}
