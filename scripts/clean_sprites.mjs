import Jimp from 'jimp'
import { readdir, mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

const DIRS = [
  { input: path.join(ROOT, 'src/assets/sprites/players'), output: path.join(ROOT, 'src/assets/sprites/players') },
  { input: path.join(ROOT, 'src/assets/sprites/bosses'),  output: path.join(ROOT, 'src/assets/sprites/bosses')  },
]

/**
 * Flood-fill from a corner to erase the background color.
 * Matches pixels within `tolerance` distance of the seed color.
 */
function floodFillTransparent(img, startX, startY, tolerance = 50) {
  const w = img.bitmap.width
  const h = img.bitmap.height
  const seedColor = Jimp.intToRGBA(img.getPixelColor(startX, startY))

  // Only fill if seed pixel is not already transparent
  if (seedColor.a < 10) return

  const visited = new Uint8Array(w * h)
  const queue = [[startX, startY]]
  visited[startY * w + startX] = 1

  const colorDist = (a, b) =>
    Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b)

  while (queue.length > 0) {
    const [cx, cy] = queue.shift()
    img.setPixelColor(0x00000000, cx, cy)

    for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      const nx = cx + dx
      const ny = cy + dy
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
      if (visited[ny * w + nx]) continue
      visited[ny * w + nx] = 1

      const c = Jimp.intToRGBA(img.getPixelColor(nx, ny))
      if (c.a > 10 && colorDist(c, seedColor) <= tolerance) {
        queue.push([nx, ny])
      }
    }
  }
}

/**
 * Remove noise: any pixel that is low-alpha AND surrounded mostly by
 * transparent pixels is an artifact — kill it.
 */
function removeNoise(img, alphaThreshold = 30) {
  const w = img.bitmap.width
  const h = img.bitmap.height

  img.scan(0, 0, w, h, function (x, y) {
    const c = Jimp.intToRGBA(img.getPixelColor(x, y))
    if (c.a > 0 && c.a < alphaThreshold) {
      img.setPixelColor(0x00000000, x, y)
    }
  })
}

async function processFile(inputPath, outputPath) {
  const img = await Jimp.read(inputPath)

  const w = img.bitmap.width
  const h = img.bitmap.height

  // Flood-fill from all 4 corners to catch any background colour
  const corners = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]
  for (const [cx, cy] of corners) {
    floodFillTransparent(img, cx, cy, 45)
  }

  // Clean up left-over near-transparent noise pixels
  removeNoise(img, 40)

  await img.writeAsync(outputPath)
  console.log(`✓  ${path.basename(outputPath)}`)
}

async function main() {
  let total = 0
  for (const { input, output } of DIRS) {
    if (!existsSync(output)) await mkdir(output, { recursive: true })

    const files = (await readdir(input)).filter(f => f.endsWith('.png'))
    for (const file of files) {
      await processFile(path.join(input, file), path.join(output, file))
      total++
    }
  }
  console.log(`\n✅  Done — ${total} sprites cleaned.`)
}

main().catch(err => { console.error(err); process.exit(1) })
