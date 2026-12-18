import numpy as np
from scipy import ndimage as ndi
W='work/'
U = np.clip(np.load(W+'lb.npy')+np.load(W+'nv.npy'),0,1)
sa = np.load(W+'shadow.npy')
# downsample by 2 for speed
U2 = U[::2,::2]; s2 = sa[::2,::2]
mask = ndi.binary_dilation(U2>0.02, iterations=25) & (ndi.binary_dilation(U2>0.02, iterations=2)==0)
best=None
for sig in [2,3,4,5,6,8,10]:
    bl = ndi.gaussian_filter(U2, sig)
    for dx in range(-4,9):
        for dy in range(-4,9):
            sh = ndi.shift(bl,(dy,dx),order=1)
            x = sh[mask]; y = s2[mask]
            k = (x*y).sum()/(x*x).sum()
            err = ((k*x-y)**2).mean()
            if best is None or err<best[0]: best=(err,sig*2,dx*2,dy*2,k)
print('best (err, sigma, dx, dy, k):', best)
