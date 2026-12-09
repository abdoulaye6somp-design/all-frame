"""Logo officiel en PNG sans perte, à 100 % (16:9) ou réduit à 90 % (9:16 : 2000×1051 → 1800×946 px), sans autre traitement.

Usage : python resize_logo.py <logo> <sortie.png> [échelle, 0.9 par défaut ; 1 = simple conversion sans perte]
Réduction Lanczos en alpha prémultiplié, à l'échelle exacte 0,9 sur les deux axes (proportions inchangées) :
la dernière ligne couvre aussi 0,1 px de transparence sous le logo.
"""
import sys

import numpy as np
from PIL import Image

S = float(sys.argv[3]) if len(sys.argv) > 3 else 0.9
src = Image.open(sys.argv[1]).convert("RGBA")
if S == 1:
    src.save(sys.argv[2], optimize=True)
    print(sys.argv[2], f"{src.size[0]}×{src.size[1]}", "conversion sans perte")
    sys.exit()
W, H = src.size
w, h = round(W * S), int(np.ceil(H * S))
pad = Image.new("RGBA", (W, int(np.ceil(h / S)) + 2), (0, 0, 0, 0))
pad.paste(src, (0, 0))
a = np.asarray(pad).astype(np.float64) / 255
pm = np.dstack([a[..., :3] * a[..., 3:], a[..., 3:]])
ch = [np.asarray(Image.fromarray(pm[..., c].astype(np.float32), "F").resize((w, h), Image.LANCZOS, box=(0, 0, W, h / S)))
      for c in range(4)]
al = np.clip(ch[3], 0, 1)
rgb = np.clip(np.dstack(ch[:3]), 0, None) / np.maximum(al, 1e-6)[..., None]
out = np.dstack([np.clip(rgb, 0, 1), al])
out[al < 1e-4] = 0
Image.fromarray((out * 255).round().astype(np.uint8), "RGBA").save(sys.argv[2], optimize=True)
print(sys.argv[2], f"{w}×{h}", f"échelle {w / W:.4f} × {h / (h / S):.4f} (source {W}×{H})")
