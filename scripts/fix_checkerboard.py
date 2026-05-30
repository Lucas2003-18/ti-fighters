import sys
import glob
from PIL import Image

def is_bg(r, g, b, a):
    if a == 0:
        return True
    # The grey squares
    if 165 <= r <= 200 and 165 <= g <= 200 and 165 <= b <= 200 and abs(r-g) < 15 and abs(g-b) < 15:
        return True
    # The white/light-grey squares (the remaining ones)
    if r >= 240 and g >= 240 and b >= 240:
        return True
    # The pure black borders that might have been part of the export grid
    if r == 0 and g == 0 and b == 0 and sum((r,g,b)) < 20: # Wait, black borders usually belong to the sprite outline. Let's not touch black.
        return False
    return False

def fast_flood_fill(img_path):
    try:
        img = Image.open(img_path).convert("RGBA")
        width, height = img.size
        pixels = img.load()
        
        # We will do a generic pass. Instead of flood fill which is risking 8-way leaks into character eyes etc,
        # what if we just detect the exact pattern?
        # A checkerboard is literally alternating 8x8 or 4x4 squares.
        # But actually, looking at the screenshot, the character has NO white pixels at the edges.
        # Let's do a 4-way flood fill! Since the grey is already gone (transparent),
        # Wait, the grey was made transparent by my previous script! So the image ALREADY has transparent pixels.
        # So we just need to remove the white chunks that are touching transparent pixels or the edge!
        
        changed = False
        queue = []
        
        # Add all edges to the queue
        for x in range(width):
            queue.append((x, 0))
            queue.append((x, height - 1))
        for y in range(height):
            queue.append((0, y))
            queue.append((width - 1, y))
            
        # We also need to add all ALREADY transparent pixels to the queue!
        for y in range(height):
            for x in range(width):
                if pixels[x, y][3] == 0:
                    queue.append((x, y))

        visited = set(queue)
        
        # 8-way directional offsets needed to jump across the checkerboard diagonal connections
        directions = [
            (0, -1), (0, 1), (-1, 0), (1, 0),
            (-1, -1), (-1, 1), (1, -1), (1, 1)
        ]
        
        while queue:
            cx, cy = queue.pop(0)
            
            for dx, dy in directions:
                nx, ny = cx + dx, cy + dy
                if 0 <= nx < width and 0 <= ny < height and (nx, ny) not in visited:
                    r, g, b, a = pixels[nx, ny]
                    if is_bg(r, g, b, a):
                        pixels[nx, ny] = (0, 0, 0, 0)
                        visited.add((nx, ny))
                        queue.append((nx, ny))
                        changed = True

        if changed:
            img.save(img_path, "PNG")
            print(f"Fixed checkerboard for {img_path}")
        else:
            print(f"No changes needed for {img_path}")
            
    except Exception as e:
        print(f"Error processing {img_path}: {e}")

if __name__ == "__main__":
    files = glob.glob("src/assets/sprites/**/*.png", recursive=True)
    for f in files:
        fast_flood_fill(f)
