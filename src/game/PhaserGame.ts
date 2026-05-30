import Phaser from 'phaser'
import { BootScene }       from './scenes/BootScene'
import { MenuScene }       from './scenes/MenuScene'
import { CharSelectScene } from './scenes/CharSelectScene'
import { GameScene }       from './scenes/GameScene'
import { BossScene }       from './scenes/BossScene'
import { MissionHubScene } from './scenes/MissionHubScene'
import { DungeonScene }    from './scenes/DungeonScene'

export function createGame(parent: string): Phaser.Game {
  return new Phaser.Game({
    type:            Phaser.WEBGL,   // explicit WebGL — correct alpha compositing for PNG sprites
    transparent:     true,           // Enable canvas transparency for accurate edge blending
    width:           1280,
    height:          720,
    parent,
    render: {
      premultipliedAlpha: false,     // Critical fix for rendering transparent PNGs without artifacts
    },
    pixelArt:        true,
    antialias:       false,
    autoFocus:       true,
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 200 },
        debug:   false,
      },
    },
    scale: {
      mode:       Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, MenuScene, CharSelectScene, GameScene, BossScene, MissionHubScene, DungeonScene],
  })
}
