"""Cover art: a ray-traced Earth centred on Arabia at sunrise. args: maps folder (NASA maps shipped with the npm package three-globe), out.jpg"""
import sys, numpy as np, cv2
D, OUT = sys.argv[1], sys.argv[2]; NIGHT = len(sys.argv) > 3  # any third argument: night side with city lights (summary cover)
W, H = 1860, 2631
CX, CY, R = W * .5, H * .665, W * .575
rd = lambda f, m=cv2.IMREAD_COLOR: cv2.imread(D + '/' + f, m).astype(np.float32) / 255
day, night, top, water, cl = rd('img/earth-blue-marble.jpg'), rd('img/earth-night.jpg'), rd('img/earth-topology.png', 0), rd('img/earth-water.png', 0), rd('clouds/clouds.png', -1)
cl = cl[..., 3] if cl.ndim == 3 and cl.shape[2] == 4 else cl.max(-1) if cl.ndim == 3 else cl
y, x = np.mgrid[0:H, 0:W].astype(np.float32)
u, v = (x - CX) / R, (CY - y) / R
r = np.hypot(u, v); on = r < 1; z = np.sqrt(np.clip(1 - r * r, 0, 1)); N = np.dstack([u, v, z])
lat0, lon0 = np.radians(24 if NIGHT else 19.5), np.radians(42 if NIGHT else 44)
yy = v * np.cos(lat0) + z * np.sin(lat0); zz = z * np.cos(lat0) - v * np.sin(lat0)
lat, lon = np.arcsin(np.clip(yy, -1, 1)), lon0 + np.arctan2(u, zz)
def tex(t, dlon=0.):
    h, w = t.shape[:2]; mx = ((np.degrees(lon) + dlon + 180) % 360) / 360 * w - .5; my = (90 - np.degrees(lat)) / 180 * h - .5
    p = np.concatenate([t[:, -4:], t, t[:, :4]], 1); return cv2.remap(p, (mx + 4).astype(np.float32), my.astype(np.float32), cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE).clip(0, 1)
n3 = lambda a: np.array(a, np.float32) / np.linalg.norm(a)
Ld = n3([.70, .66, -.10] if NIGHT else [-.62, .60, .50]); nl = (N * Ld).sum(-1)
d = tex(day); d = cv2.addWeighted(d, 1.9, cv2.GaussianBlur(d, (0, 0), 2.2), -.9, 0).clip(0, 1)
hgt = cv2.GaussianBlur(tex(top), (0, 0), 1.2); gx, gy = cv2.Sobel(hgt, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(hgt, cv2.CV_32F, 0, 1, ksize=3)
relief = np.clip(1 + (gx * 1 + gy * 1) * 1.5, .55, 1.6)
wt = tex(water)[..., None]; g = d.mean(-1, keepdims=True); d = (g + (d - g) * 1.45).clip(0, 1) ** .82
d *= np.where(wt > .5, 1, relief[..., None])
c = tex(cl, 38.); c = np.clip((c - .12) * 1.15, 0, 1)
arab = np.exp(-(((np.degrees(lat) - 24) / 13) ** 2 + ((np.degrees(lon) - 45) / 15) ** 2)); c *= 1 - .85 * arab
sh = np.roll(np.roll(c, 9, 0), 9, 1)
lit = np.clip((nl + .10) / .75, 0, 1) ** .85
sun = np.dstack([.86 + .1 * lit, .95 + .02 * lit, np.ones_like(lit)])
col = d * (1 - .45 * sh[..., None]) * lit[..., None] * 1.32 * sun
hv = n3(Ld + np.array([0, 0, 1])); sp = np.clip((N * hv).sum(-1), 0, 1) ** 42
col += wt * (sp * lit)[..., None] * np.array([.62, .78, .9]) * .55
col = col * (1 - c[..., None]) + c[..., None] * (np.clip(lit * 1.12, 0, 1.1))[..., None] * np.array([1., .99, .97])
dark = np.clip(1 - lit * 2.6, 0, 1); nt = tex(night); city = np.clip(nt[..., 2] - nt[..., 0] * .55 - .12, 0, 1) * (4.2 if NIGHT else 1.9)
gl = cv2.GaussianBlur(city, (0, 0), 5)
col += (dark * city)[..., None] * np.array([.42, .78, 1.]) * 1.5 + (dark * gl)[..., None] * np.array([.1, .45, 1.]) * 1.1 + (dark[..., None] * d * (np.array([.42, .27, .15]) if NIGHT else np.array([.13, .09, .04])))
fr = (1 - z) ** 2.6; ray = np.clip(nl * .75 + .42, 0, 1)
A, G = (np.array([1., .62, .25]), np.array([1., .38, .30])) if NIGHT else (np.array([1., .86, .35]), np.array([.55, 1., .35]))
col += (fr * ray)[..., None] * (A * .75 + G * .25) * 1.05
# space: deep green-blue, stars, a soft milky band
rng = np.random.default_rng(7); bg = np.zeros((H, W, 3), np.float32); t = (y / H)[..., None]
bg += np.array([.085, .062, .012]) * (1 - t) + np.array([.05, .035, .008]) * t
band = np.zeros((H, W), np.float32)
for s, a in ((210, 1.), (90, .6), (38, .35), (15, .2)): k = cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0), s); band += a * k / k.std()
q = np.exp(-((y - (.33 * H - .42 * (x - W / 2))) / (.12 * H)) ** 2) * np.clip(.5 + band * .3, 0, 1.6)
bg += q[..., None] * np.array([.24, .23, .06]) * .55
st = np.zeros((H, W), np.float32); n = 5200; px, py = rng.integers(3, W - 3, n), rng.integers(3, H - 3, n); st[py, px] = rng.pareto(1.9, n).clip(0, 9) * .2 + .08
star = st + cv2.GaussianBlur(st, (0, 0), 1.1) * 4 + cv2.GaussianBlur(np.where(st > 1.5, st, 0), (0, 0), 4) * 9; bg += star[..., None] * np.array([1., .96, .88])
a = np.arctan2(v, u); e = np.clip(r - 1, 0, None); la = np.arctan2(Ld[1], Ld[0]); face = np.clip(np.cos(a - la) * .62 + .46, 0.05, 1.1)
bg += (np.exp(-e / .012) * .95 * face)[..., None] * np.array([1., .92, .55]) + (np.exp(-e / .055) * .62 * face)[..., None] * A + (np.exp(-e / .20) * .36 * face)[..., None] * G
m = np.clip((1 - r) * R + .5, 0, 1)[..., None]; img = bg * (1 - m) + col * m
# sunrise on the limb
sx, sy = CX + np.cos(la) * R * 1.0, CY - np.sin(la) * R * 1.0; dx, dy = (x - sx) / W, (y - sy) / W; q = np.hypot(dx, dy)
an = np.arctan2(dy, dx); rays = np.zeros_like(q)
for k, amp, ph in ((6, .5, .4), (14, .3, 1.7), (31, .2, .2)): rays += amp * np.abs(np.cos(an * k / 2 + ph)) ** 24
img += (np.exp(-(q / .020) ** 2) * 1.6 + .035 / (q + .035) * np.exp(-q / .11) * 1.15)[..., None] * np.array([.80, .95, 1.])
img += (np.exp(-q / .20) * .75)[..., None] * np.array([.12, .58, 1.]) + (rays * np.exp(-q / .13) * .5)[..., None] * np.array([.38, .80, 1.])
b = cv2.GaussianBlur(np.clip(img - .72, 0, 1), (0, 0), 22); img = img + b * .55
# keep the top calm for the title and the bottom dark for the name box
img *= (1 - .62 * np.clip((y / H - .80) / .20, 0, 1) ** 1.2)[..., None]
img = 1 - np.exp(-np.clip(img, 0, None) * 1.28); img = img / (1 - np.exp(-1.28 * 1.25)); img += rng.normal(0, .006, (H, W, 1))
cv2.imwrite(OUT, (img.clip(0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88])
