import json, os
cfg = json.load(open('/home/user/Claude/reels/edit/shots.json'))
FPS, T = 30, 10
TR = {'recap': ['fade','flash','fade','diamond','flash','fade','fade','flash','fade','fade','diamond','flash','fade','fade','flash','fade'],
      'lideranca': ['fade','fade','diamond','fade','flash','fade','fade','flash','fade','fade','diamond','flash'],
      'bastidores': ['fade','flash','fade','diamond','fade','flash','fade','fade','flash','fade','fade','diamond','flash']}
# (shot, offset em frames, duração, label, linhas, linha de destaque, tipo)
TITLES = {
 'recap': [(0,8,80,'REVOLUTION AGENCY',['Pijama','Party'],1,'big'),
           (4,8,72,'UMA NOITE',['para celebrar.'],0,'big'),
           (8,8,130,None,['Quem cresce junto,','celebra junto.'],1,'big'),
           (11,10,100,'EM PRIMEIRO LUGAR',['Gratidão.'],0,'big'),
           (13,8,85,'NOSSA EQUIPE',['Uma família.'],0,'big')],
 'lideranca': [(0,10,120,'ANTES DE TUDO',['Gratidão.'],0,'big'),
               (1,15,110,None,['Fé que','nos une.'],1,'big'),
               (3,6,100,'LIFE PLANNER · REVOLUTION',['Jussara Ferreira'],None,'name'),
               (4,4,100,None,['Eu não estava','pronta.'],None,'big'),
               (5,4,100,None,['Eu estava','disposta.'],1,'big'),
               (6,8,105,None,['Vendas não','é dom.'],None,'big'),
               (7,4,105,None,['É método.'],0,'big'),
               (8,8,220,'NOSSOS VALORES',['Deus.','Família.','Disciplina.'],0,'big'),
               (10,4,85,None,['Vender é','servir.'],1,'big'),
               (11,8,105,'PIJAMA PARTY',['Liderança','pelo exemplo.'],1,'big')],
 'bastidores': [(0,8,80,'PIJAMA PARTY',['Bastidores'],0,'big'),
                (1,6,85,'MESA POSTA',['Comida boa.'],0,'big'),
                (3,6,95,None,['Mimos para','cada uma.'],1,'big'),
                (7,6,90,None,['Muitas','risadas.'],1,'big'),
                (9,8,120,None,['Aqui ninguém','cresce sozinha.'],1,'big'),
                (12,4,85,None,['Isso é','família.'],1,'big')],
}
os.makedirs('/home/user/Claude/reels/remotion/src/pp', exist_ok=True)
for vid in TR:
    shots = [{'file': f'{vid}-{i:02d}.mp4', 'dur': d, 'tr': TR[vid][i]} for i, (_, _, d) in enumerate(cfg[vid])]
    starts, c = [], 0
    for s in shots: starts.append(c); c += round(s['dur']*FPS) - T
    titles = []; last_end = -99
    for (si, off, dur, label, lines, acc, kind) in TITLES[vid]:
        at = max(starts[si]+off, last_end + 8); last_end = at + dur
        t = {'at': at, 'dur': dur, 'lines': lines, 'kind': kind}
        if label: t['label'] = label
        if acc is not None: t['accent'] = acc
        titles.append(t)
    json.dump({'shots': shots, 'titles': titles}, open(f'/home/user/Claude/reels/remotion/src/pp/{vid}.json','w'), ensure_ascii=False, indent=1)
    print(vid, 'dur', (c + 105) / FPS, 's')
