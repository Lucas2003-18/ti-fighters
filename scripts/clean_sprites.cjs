const { Jimp } = require('jimp')
const { readdir, mkdir } = require('fs/promises')
const { existsSync } = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')

const DIRS = [
  { input: path.join(ROOT, 'src/assets/sprites/players'), output: path.join(ROOT, 'src/assets/sprites/players') },
  { input: path.join(ROOT, 'src/assets/sprites/bosses'),  output: path.join(ROOT, 'src/assets/sprites/bosses')  },
]

function colorDist(a, b) {
  return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b)
}

function intToRGBA(i) {
  return {
    r: (i >>> 24) & 0xff,
    g: (i >>> 16) & 0xff,
    b: (i >>> 8)  & 0xff,
    a:  i         & 0xff,
  }
}

function floodFillTransparent(img, startX, startY, tolerance = 45) {
  const w = img.bitmap.width
  const h = img.bitmap.height
  const seedColor = intToRGBA(img.getPixelColor(startX, startY))
  if (seedColor.a < 10) return  // already transparent

  const visited = new Uint8Array(w * h)
  const queue = [[startX, startY]]
  visited[startY * w + startX] = 1

  while (queue.length > 0) {
    const [cx, cy] = queue.shift()
    img.setPixelColor(0x00000000, cx, cy)

    for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      const nx = cx + dx
      const ny = cy + dy
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
      if (visited[ny * w + nx]) continue
      visited[ny * w + nx] = 1

      const c = intToRGBA(img.getPixelColor(nx, ny))
      if (c.a > 10 && colorDist(c, seedColor) <= tolerance) {
        queue.push([nx, ny])
      }
    }
  }
}

function removeNoise(img, alphaThreshold = 35) {
  const w = img.bitmap.width
  const h = img.bitmap.height
  img.scan(0, 0, w, h, function (x, y) {
    const c = intToRGBA(img.getPixelColor(x, y))
    if (c.a > 0 && c.a < alphaThreshold) {
      img.setPixelColor(0x00000000, x, y)
    }
  })
}

async function processFile(inputPath, outputPath) {
  const img = await Jimp.read(inputPath)
  const w = img.bitmap.width
  const h = img.bitmap.height

  // Flood-fill from all 4 corners
  for (const [cx, cy] of [[0,0],[w-1,0],[0,h-1],[w-1,h-1]]) {
    floodFillTransparent(img, cx, cy, 45)
  }

  removeNoise(img, 35)

  await img.write(outputPath)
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
