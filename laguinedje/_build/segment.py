import os; os.makedirs('work', exist_ok=True)
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
W='work/'
a = np.array(Image.open('source/original-fond-clair.png').convert('RGBA')).astype(np.float64)/255
b = np.array(Image.open('source/original-fond-sombre.png').convert('RGBA')).astype(np.float64)/255
al, bl = a[...,3], b[...,3]
pa = a[...,:3]*al[...,None]; pb = b[...,:3]*bl[...,None]
LB = np.array([58,182,255])/255; NV = np.array([3,28,105])/255; S = 117/255
# region where the two files differ = fish + text
diff = np.abs(pa-pb).sum(-1) > 0.05
diffd = ndi.binary_dilation(diff, iterations=3)
lab, n = ndi.label(diffd)
print('components', n)
fish = np.zeros_like(al); text = np.zeros_like(al); other = np.zeros(al.shape,bool)
sizes = ndi.sum(np.ones_like(al), lab, range(1,n+1))
for i in range(1,n+1):
    m = lab==i
    # coverage from 69 (white on transparent; no shadow there)
    cov = bl*m
    col = (pa[m & (al>0.9)]).mean(0) if (m&(al>0.9)).any() else np.zeros(3)
    kind = 'fish' if col.max()<0.2 else ('text' if col[2]>0.8 else 'other')
    print(i, int(sizes[i-1]), col.round(2), kind)
    if kind=='fish': fish = np.maximum(fish, cov)
    elif kind=='text': text = np.maximum(text, cov)
    else: other |= m
# arcs: unmix p - S*alpha = c1*(LB-S) + c2*(NV-S)
M = np.stack([LB-S, NV-S],1)  # 3x2
rhs = (pa - S*al[...,None]).reshape(-1,3).T
sol, *_ = np.linalg.lstsq(M, rhs, rcond=None)
c1 = np.clip(sol[0].reshape(al.shape),0,1); c2 = np.clip(sol[1].reshape(al.shape),0,1)
c1[diffd]=0; c2[diffd]=0
tot = np.clip(c1+c2,0,0.999)
sa = np.clip((al - tot)/(1-tot),0,1); sa[diffd]=0
np.save(W+'fish.npy', fish); np.save(W+'text.npy', text); np.save(W+'lb.npy', c1); np.save(W+'nv.npy', c2); np.save(W+'shadow.npy', sa)
for name, arr in [('fish',fish),('text',text),('lb',c1),('nv',c2),('shadow',sa)]:
    Image.fromarray((255-arr*255).astype(np.uint8)).save(W+f'cov_{name}.png')
    ys,xs = np.where(arr>0.5)
    if len(ys): print(name, 'bbox', xs.min(), ys.min(), xs.max(), ys.max(), 'max', arr.max().round(3))
