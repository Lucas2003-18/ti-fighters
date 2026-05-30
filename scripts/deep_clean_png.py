from PIL import Image
import glob

def clean_image(filepath):
    try:
        img = Image.open(filepath).convert("RGBA")
        base_data = list(img.getdata())
        w, h = img.size
        
        visited = [False] * (w * h)
        components = []
        
        for idx in range(w * h):
            if not visited[idx] and base_data[idx][3] > 0:
                # BFS
                q = [idx]
                visited[idx] = True
                comp_pixels = [idx]
                
                head = 0
                while head < len(q):
                    curr = q[head]
                    head += 1
                    
                    cx = curr % w
                    cy = curr // w
                    
                    # 8-way connectivity
                    for dx, dy in [(-1,0), (1,0), (0,-1), (0,1), (-1,-1), (1,1), (-1,1), (1,-1)]:
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h:
                            n_idx = ny * w + nx
                            if not visited[n_idx] and base_data[n_idx][3] > 0:
                                visited[n_idx] = True
                                q.append(n_idx)
                                comp_pixels.append(n_idx)
                                
                components.append(comp_pixels)
        
        total_deleted = 0
        new_data = list(base_data)
        for comp in components:
            if len(comp) < 180:
                for c_idx in comp:
                    new_data[c_idx] = (0, 0, 0, 0)
                total_deleted += 1
                
        if total_deleted > 0:
            cleaned_img = Image.new("RGBA", (w, h))
            cleaned_img.putdata(new_data)
            cleaned_img.save(filepath, "PNG")
            print(f"Cleaned {filepath}: Removed {total_deleted} tiny fragments")
            
    except Exception as e:
        print(f"Failed {filepath}: {e}")

if __name__ == "__main__":
    files = glob.glob("src/assets/sprites/**/*.png", recursive=True)
    for f in files:
        clean_image(f)
