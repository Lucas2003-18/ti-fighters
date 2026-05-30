import Phaser from 'phaser'

export type EnemyType = 'basic' | 'fast' | 'boss'

export interface WaveConfig {
  enemyCount:   number
  enemyType:    EnemyType
  checkpointX:  number   // camera.scrollX target after wave is cleared
}

export interface WaveCallbacks {
  spawnEnemy(x: number, y: number, type: EnemyType): void
  onWaveCleared(waveIndex: number, nextCheckpointX: number): void
  onAllWavesCleared(): void
}

export class WaveManager {
  private waves:   WaveConfig[]
  private cb:      WaveCallbacks
  private waveIdx  = -1
  private alive    = 0
  private _active  = false

  constructor(waves: WaveConfig[], cb: WaveCallbacks) {
    this.waves = waves
    this.cb    = cb
  }

  get index()    { return this.waveIdx }
  get total()    { return this.waves.length }
  get isActive() { return this._active }

  /** Spawn the next wave. spawnX = world X where enemies enter (right of screen). */
  startNext(spawnX: number, laneTop: number, laneBottom: number): boolean {
    this.waveIdx++
    if (this.waveIdx >= this.waves.length) return false

    const wave      = this.waves[this.waveIdx]
    this.alive      = wave.enemyCount
    this._active    = true

    for (let i = 0; i < wave.enemyCount; i++) {
      const x = spawnX + i * 110 + Phaser.Math.Between(30, 70)
      const y = Phaser.Math.Between(laneTop + 24, laneBottom - 24)
      this.cb.spawnEnemy(x, y, wave.enemyType)
    }

    return true
  }

  /** Call this every time an enemy is destroyed. */
  enemyDied(): void {
    if (!this._active) return
    this.alive = Math.max(0, this.alive - 1)
    if (this.alive > 0) return

    this._active     = false
    const wave       = this.waves[this.waveIdx]
    const isLast     = this.waveIdx >= this.waves.length - 1

    if (isLast) {
      this.cb.onAllWavesCleared()
    } else {
      this.cb.onWaveCleared(this.waveIdx, wave.checkpointX)
    }
  }
}
