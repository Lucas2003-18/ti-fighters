import sys
import glob
from PIL import Image

def process_file(filepath):
    try:
        img = Image.open(filepath).convert("RGBA")
        width, height = img.size
        pixels = img.load()
        
        # We will do a generic replacement for the checkerboard ranges.
        # The checkerboard consists of tiles around (176,176,174)
        for y in range(height):
            for x in range(width):
                r, g, b, a = pixels[x, y]
                # Identify greyish pixels typical of the baked-in grid
                if a > 0 and 170 <= r <= 220 and 170 <= g <= 220 and 170 <= b <= 220 and abs(r-g) < 10 and abs(g-b) < 10:
                    pixels[x, y] = (0, 0, 0, 0)
                # Darker grid borders sometimes found
                elif a > 0 and 100 <= r <= 130 and 100 <= g <= 130 and 100 <= b <= 130 and abs(r-g) < 10 and abs(g-b) < 10:
                    pixels[x, y] = (0, 0, 0, 0)
                    
        # Check an alternative common grey background value (e.g. 0x0d0d1a or similar dark borders, but we skip)
        img.save(filepath, "PNG")
        print(f"Processed: {filepath}")
    except Exception as e:
        print(f"Error processing {filepath}: {e}")

if __name__ == "__main__":
    files = glob.glob("src/assets/sprites/**/*.png", recursive=True)
    for f in files:
        process_file(f)
