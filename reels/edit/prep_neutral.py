# Refaz os trechos dos vídeos 2 e 3 com cor neutra e balanço de branco medido por trecho.
import json, subprocess, sys, glob, os, io
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
up = glob.glob('/root/.claude/uploads/*/')[0]
cfg = json.load(open('/home/user/Claude/reels/edit/shots.json'))
out = '/home/user/Claude/reels/remotion/public/pp'
BASE = ("hqdn3d=1.2:1.2:4:4,eq=contrast=1.07:brightness=0.01:saturation=1.04,"
        "curves=master='0/0 0.06/0.045 0.25/0.22 0.5/0.5 0.78/0.82 1/0.985',vibrance=0.08")
def pre(k):
    # HDR (HLG) do iPhone -> SDR bt709 de forma explícita
    if cfg['files'][k].endswith('.mov'):
        return ("zscale=tin=arib-std-b67:pin=bt2020:min=bt2020nc:t=linear:npl=100,format=gbrpf32le,"
                "zscale=p=bt709,tonemap=tonemap=hable:desat=0.5,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,eq=brightness=0.03:gamma=1.12,")
    return ""
def gains(src, s, d, k):
    rs, gs, bs = [], [], []
    for t in (s + d*0.2, s + d*0.5, s + d*0.8):
        png = subprocess.run(['ffmpeg','-v','error','-ss',str(t),'-i',src,'-frames:v','1','-vf',
            pre(k)+"scale=270:480,"+BASE,'-f','image2pipe','-vcodec','png','-'], capture_output=True).stdout
        a = np.asarray(Image.open(io.BytesIO(png)).convert('RGB')).astype(float)/255
        mx, mn = a.max(2), a.min(2); sat = (mx-mn)/(mx+1e-6)
        m = (sat < 0.25) & (mx > 0.3) & (mx < 0.95)
        if m.mean() < 0.01: continue
        rs.append(a[...,0][m].mean()); gs.append(a[...,1][m].mean()); bs.append(a[...,2][m].mean())
    if not rs: return 1.0, 1.0
    r, g, b = np.mean(rs), np.mean(gs), np.mean(bs)
    # alvo: neutro com um toque mínimo de calor (B/G 0.97)
    gr = float(np.clip(g/r, 0.88, 1.06)); gb = float(np.clip(0.97*g/b, 0.95, 1.18))
    return gr, gb
jobs = []
for vid in ('lideranca', 'bastidores'):
    for i, (k, s, d) in enumerate(cfg[vid]):
        if os.environ.get('ONLY') and k not in os.environ['ONLY']: continue
        src = up + cfg['files'][k]
        gr, gb = gains(src, s, d, k)
        sharp = 'unsharp=5:5:0.9' if k == 'A' else 'unsharp=5:5:0.45'
        vf = (f"{pre(k)}fps=30,scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,"
              f"{BASE},colorchannelmixer=rr={gr:.3f}:bb={gb:.3f},{sharp},format=yuv420p")
        print(f"{vid}-{i:02d} {k} R x{gr:.3f} B x{gb:.3f}")
        jobs.append(['ffmpeg','-v','error','-y','-ss',str(s),'-i',src,'-t',str(d+0.5),'-an','-vf',vf,
                     '-c:v','libx264','-preset','medium','-crf','16','-g','15','-color_primaries','bt709',
                     '-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',f"{out}/{vid}-{i:02d}.mp4"])
with ThreadPoolExecutor(3) as ex:
    for r in ex.map(lambda c: subprocess.run(c).returncode, jobs):
        if r: print('FAIL'); sys.exit(1)
print('ok', len(jobs))
