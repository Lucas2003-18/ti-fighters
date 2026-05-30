/**
 * clean-sprites.js
 * Reads all PNG sprites from players/ and bosses/,
 * detects background color at (0,0), flood-fills it transparent,
 * removes edge noise (alpha < 30 → fully transparent),
 * saves cleaned files to src/assets/sprites/cleaned/ preserving filenames.
 */
const { Jimp } = require('jimp')
const { readdir, mkdir } = require('fs/promises')
const { existsSync, statSync } = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')

const DIRS = [
  {
    input:  path.join(ROOT, 'src/assets/sprites/players'),
    output: path.join(ROOT, 'src/assets/sprites/cleaned'),
  },
  {
    input:  path.join(ROOT, 'src/assets/sprites/bosses'),
    output: path.join(ROOT, 'src/assets/sprites/cleaned'),
  },
]

function intToRGBA(i) {
  return {
    r: (i >>> 24) & 0xff,
    g: (i >>> 16) & 0xff,
    b: (i >>> 8)  & 0xff,
    a:  i         & 0xff,
  }
}

function colorDist(a, b) {
  return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b)
}

/**
 * Flood-fill transparent from (startX, startY) outward,
 * replacing pixels similar to the seed color within tolerance.
 */
function floodFillTransparent(img, startX, startY, tolerance = 40) {
  const w = img.bitmap.width
  const h = img.bitmap.height
  const seed = intToRGBA(img.getPixelColor(startX, startY))
  if (seed.a < 10) return  // already transparent, nothing to do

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
      if (c.a > 10 && colorDist(c, seed) <= tolerance) {
        queue.push([nx, ny])
      }
    }
  }
}

/** Remove semi-transparent edge fringe (alpha < threshold → fully transparent). */
function removeNoise(img, threshold = 30) {
  const w = img.bitmap.width
  const h = img.bitmap.height
  img.scan(0, 0, w, h, function (x, y) {
    const c = intToRGBA(img.getPixelColor(x, y))
    if (c.a > 0 && c.a < threshold) {
      img.setPixelColor(0x00000000, x, y)
    }
  })
}

async function processFile(inputPath, outputPath) {
  const img = await Jimp.read(inputPath)
  const w = img.bitmap.width
  const h = img.bitmap.height

  const beforeOpaque = (() => {
    let count = 0
    img.scan(0, 0, w, h, function (x, y) {
      if ((intToRGBA(img.getPixelColor(x, y)).a) > 10) count++
    })
    return count
  })()

  // Flood-fill from all 4 corners to remove background
  for (const [cx, cy] of [[0,0],[w-1,0],[0,h-1],[w-1,h-1]]) {
    floodFillTransparent(img, cx, cy, 40)
  }

  removeNoise(img, 30)

  const afterOpaque = (() => {
    let count = 0
    img.scan(0, 0, w, h, function (x, y) {
      if ((intToRGBA(img.getPixelColor(x, y)).a) > 10) count++
    })
    return count
  })()

  await img.write(outputPath)

  const removed = beforeOpaque - afterOpaque
  console.log(`  ✓  ${path.basename(outputPath).padEnd(40)} ${beforeOpaque.toString().padStart(7)} → ${afterOpaque.toString().padStart(7)} opaque px  (removed ${removed})`)
}

async function main() {
  console.log('\n🎨  TI Fighters — Sprite Transparency Cleaner\n')

  let total = 0
  for (const { input, output } of DIRS) {
    if (!existsSync(output)) await mkdir(output, { recursive: true })
    if (!existsSync(input)) {
      console.warn(`  ⚠  Input dir not found: ${input}`)
      continue
    }

    const files = (await readdir(input)).filter(f => f.endsWith('.png'))
    if (files.length === 0) {
      console.warn(`  ⚠  No PNGs found in: ${input}`)
      continue
    }

    console.log(`\n📁  ${input}`)
    for (const file of files) {
      await processFile(path.join(input, file), path.join(output, file))
      total++
    }
  }

  console.log(`\n✅  Done — ${total} sprites cleaned → src/assets/sprites/cleaned/\n`)
}

main().catch(err => { console.error('\n❌ Error:', err.message); process.exit(1) })
