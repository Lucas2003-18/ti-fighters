import Phaser from 'phaser'
import { EventBus } from '../EventBus'

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene')
  }

  create() {
    const { width, height } = this.scale

    // Fundo
    this.add.rectangle(0, 0, width, height, 0x0d0d1a).setOrigin(0)

    // Grid de pontos decorativo
    const graphics = this.add.graphics()
    graphics.fillStyle(0x2a2a50, 0.5)
    for (let x = 0; x < width; x += 32) {
      for (let y = 0; y < height; y += 32) {
        graphics.fillRect(x, y, 1, 1)
      }
    }

    // Título
    this.add.text(width / 2, height * 0.28, 'TI FIGHTERS', {
      fontSize: '36px',
      fontFamily: 'monospace',
      color: '#00e5a0',
      letterSpacing: 8,
    }).setOrigin(0.5)

    this.add.text(width / 2, height * 0.38, 'GRUPO UNI-X', {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#7b61ff',
      letterSpacing: 6,
    }).setOrigin(0.5)

    this.add.text(width / 2, height * 0.46, '"O servidor caiu. O ticket foi aberto."', {
      fontSize: '11px',
      fontFamily: 'monospace',
      color: '#6666aa',
    }).setOrigin(0.5)

    // Botão iniciar (pisca)
    const startText = this.add.text(width / 2, height * 0.62, '▶  INICIAR JOGO', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#00e5a0',
      letterSpacing: 4,
    })
    
    // Hit area larger than the text
    startText.setOrigin(0.5)
      .setInteractive({ useHandCursor: true, hitArea: new Phaser.Geom.Rectangle(-40, -10, 160, 40), hitAreaCallback: Phaser.Geom.Rectangle.Contains })

    startText.on('pointerover', () => startText.setColor('#ffffff'))
    startText.on('pointerout', () => startText.setColor('#00e5a0'))
    const startGame = () => {
      console.log('Botão INICIAR clicado!')
      this.scene.start('CharSelectScene')
    }

    startText.on('pointerup', startGame)

    // Shortcut: Press ENTER to start
    this.input.keyboard?.once('keydown-ENTER', startGame)

    // Debug: Global input listener to verify coordinate alignment
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      console.log(`Clique Global: X=${Math.round(pointer.x)}, Y=${Math.round(pointer.y)}`)
    })

    // Pisca
    this.tweens.add({
      targets: startText,
      alpha: 0.01,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Stepped',
      easeParams: [1],
    })

    // Versão
    this.add.text(width - 12, height - 12, 'v0.1.0 — PRE-ALPHA', {
      fontSize: '9px',
      fontFamily: 'monospace',
      color: '#333355',
    }).setOrigin(1, 1)

    // Atalho Secreto Admin (CTRL + ALT + A)
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (event.ctrlKey && event.altKey && event.code === 'KeyA') {
        EventBus.emit('admin:open')
      }
    })

    EventBus.emit('scene:change', { scene: 'MenuScene' })
  }
}
