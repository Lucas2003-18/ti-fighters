from PIL import Image
img = Image.open('src/assets/sprites/players/robert-spritesheet.png').convert("RGBA")
colors = set()
for x in range(20, 40):
  for y in range(20, 40):
    p = img.getpixel((x,y))
    if p[3] > 0:
      colors.add(p)
print(list(colors)[:10])
