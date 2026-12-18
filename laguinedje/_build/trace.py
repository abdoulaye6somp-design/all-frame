"""Tracé vectoriel avec lissage des contours (angles/pointes préservés), puis ajustement Bézier par potrace."""
import numpy as np, subprocess, json, re, sys
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage import measure
from svgelements import SVG, Path, Matrix
W='work/'; UP=4
# name: (sigma de lissage en px source, seuil d'angle en degrés, alphamax potrace, opttol)
CFG = {'lb':(3.0,55,1.2,0.6),'nv':(3.0,55,1.2,0.6),'fish':(5.0,50,1.1,0.5),'text':(0.0,0,0.9,0.5)}

def resample(c, step):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(c,axis=0).T))]
    n = max(int(d[-1]/step), 8)
    t = np.linspace(0, d[-1], n, endpoint=False)
    return np.c_[np.interp(t,d,c[:,0]), np.interp(t,d,c[:,1])]

def gauss_kernel(s):
    r = int(3*s)+1; x = np.arange(-r,r+1); k = np.exp(-x*x/(2*s*s)); return k/k.sum(), r

def smooth_closed(p, sig, ang_thr, k_win):
    n = len(p)
    # turning angle at each point over window k_win
    a = p - np.roll(p, k_win, 0); b = np.roll(p, -k_win, 0) - p
    ang = np.degrees(np.arccos(np.clip((a*b).sum(1)/(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1)+1e-9),-1,1)))
    corners = []
    if ang_thr > 0:
        cand = np.where(ang > ang_thr)[0]
        # keep local maxima, separated by > 2*k_win
        for i in cand[np.argsort(-ang[cand])]:
            if all(min(abs(i-j), n-abs(i-j)) > 2*k_win for j in corners): corners.append(i)
    corners = sorted(corners)
    k, r = gauss_kernel(sig)
    if not corners:
        pad = np.r_[p[-r:], p, p[:r]]
        return np.c_[np.convolve(pad[:,0],k,'valid'), np.convolve(pad[:,1],k,'valid')], 0
    out = p.copy()
    for ci, c0 in enumerate(corners):
        c1 = corners[(ci+1) % len(corners)]
        idx = np.arange(c0, c1+1) if c1 > c0 else np.r_[np.arange(c0, n), np.arange(0, c1+1)]
        seg = p[idx]
        if len(seg) < 5: continue
        rr = min(r, len(seg)-1)
        # réflexion ponctuelle aux extrémités -> extrémités (angles) fixes
        left = 2*seg[0] - seg[1:rr+1][::-1]; right = 2*seg[-1] - seg[-rr-1:-1][::-1]
        padded = np.r_[left, seg, right]
        kk, _ = gauss_kernel(sig) if rr == r else gauss_kernel(max(rr/3, 0.5))
        rk = (len(kk)-1)//2
        padded = np.r_[np.repeat(padded[:1], rk, 0), padded, np.repeat(padded[-1:], rk, 0)]
        sm = np.c_[np.convolve(padded[:,0],kk,'valid'), np.convolve(padded[:,1],kk,'valid')][rr:rr+len(seg)]
        out[idx[1:-1]] = sm[1:-1]
    return out, len(corners)

out = {}
for name,(sig, thr, alpha, opt) in CFG.items():
    cov = np.load(W+name+'.npy')
    m = cov > 0.5
    lab,n = ndi.label(m); sizes = ndi.sum(m,lab,range(1,n+1))
    keep = np.isin(lab, [i+1 for i,s in enumerate(sizes) if s>=100])
    cov = cov*ndi.binary_dilation(keep, iterations=3)
    big = np.clip(ndi.zoom(cov, UP, order=3), 0, 1)
    big = ndi.gaussian_filter(big, 1.0)
    if sig > 0:
        cs = measure.find_contours(np.pad(big,2), 0.5)
        img = Image.new('L', (big.shape[1], big.shape[0]), 0)
        ncorner = 0
        for c in cs:
            if len(c) < 20: continue
            p = resample(c[:, ::-1] - 2, 1.0)   # (x, y) en px x4
            ps, nc = smooth_closed(p, sig*UP, thr, int(3*UP))
            ncorner += nc
            mask = Image.new('L', img.size, 0)
            ImageDraw.Draw(mask).polygon([tuple(q) for q in ps], fill=255)
            img = Image.fromarray(np.bitwise_xor(np.array(img), np.array(mask)))
        bw = np.array(img) > 127
        print(name, 'contours', len(cs), 'angles conservés', ncorner)
    else:
        bw = big > 0.5
    Image.fromarray(((~bw)*255).astype(np.uint8)).convert('1').save(W+f'{name}.pbm')
    subprocess.run(['potrace','-s','-a',str(alpha),'-O',str(opt),'-t','60','--flat',W+f'{name}.pbm','-o',W+f'{name}_raw.svg'],check=True)
    svg = SVG.parse(W+f'{name}_raw.svg', reify=True)
    ds = []
    for e in svg.elements():
        if isinstance(e, Path):
            p = Path(e) * Matrix.scale(0.75/UP); p.reify(); ds.append(p.d())
    d = re.sub(r'-?\d+\.\d+', lambda mm: f'{float(mm.group()):.2f}'.rstrip('0').rstrip('.'), ' '.join(ds))
    out[name] = d
    print(name, len(d))
json.dump(out, open('paths.json','w'))
