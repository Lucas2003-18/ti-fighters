from PIL import Image, ImageDraw
import glob

def process(filepath):
    try:
        # Load and ensure RGBA
        img = Image.open(filepath).convert("RGBA")
        
        # In Pillow, floodfill operates on the image in-place.
        # We start at (0, 0) which is definitively the background.
        # Thresh of 30-40 handles the "noisy grid" compression artifact.
        
        # We might need to run it a few times from the corners to ensure 
        # all outer edges of the background are hit.
        w, h = img.size
        
        corners = [(0, 0), (w-1, 0), (0, h-1), (w-1, h-1)]
        
        for c in corners:
            ImageDraw.floodfill(img, c, (0, 0, 0, 0), thresh=45)
            
        img.save(filepath, "PNG")
        print(f"Processed automatically: {filepath}")
        
    except Exception as e:
        print(f"Error on {filepath}: {e}")

if __name__ == "__main__":
    files = glob.glob("src/assets/sprites/**/*.png", recursive=True)
    for f in files: process(f)

