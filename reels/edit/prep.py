import json, subprocess, sys, glob, os
from concurrent.futures import ThreadPoolExecutor
up = glob.glob('/root/.claude/uploads/*/')[0]
cfg = json.load(open('/home/user/Claude/reels/edit/shots.json'))
out = '/home/user/Claude/reels/remotion/public/pp'; os.makedirs(out, exist_ok=True)
G = ("hqdn3d=1.2:1.2:4:4,eq=contrast=1.09:brightness=0.015:saturation=1.07:gamma=0.97,"
     "colorbalance=rs=-0.03:bs=0.04:rm=0.02:bm=-0.02:rh=0.05:gh=0.02:bh=-0.05,"
     "curves=master='0/0 0.06/0.04 0.25/0.21 0.5/0.5 0.78/0.83 1/0.98',vibrance=0.12")
jobs = []
for vid in ('recap', 'lideranca', 'bastidores'):
    for i, (k, s, d) in enumerate(cfg[vid]):
        src = up + cfg['files'][k]
        sharp = 'unsharp=5:5:0.9' if k == 'A' else 'unsharp=5:5:0.45'
        vf = f"fps=30,scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,{G},{sharp},format=yuv420p"
        dst = f"{out}/{vid}-{i:02d}.mp4"
        jobs.append(['ffmpeg','-v','error','-y','-ss',str(s),'-i',src,'-t',str(d+0.5),'-an','-vf',vf,
                     '-c:v','libx264','-preset','medium','-crf','16','-g','15','-movflags','+faststart',dst])
def run(c):
    r = subprocess.run(c); return r.returncode, c[-1]
with ThreadPoolExecutor(3) as ex:
    for rc, f in ex.map(run, jobs):
        if rc: print('FAIL', f); sys.exit(1)
print('ok', len(jobs))
