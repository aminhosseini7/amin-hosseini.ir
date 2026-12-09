import json
from pathlib import Path
r=json.loads((Path(__file__).parent/'case-results.json').read_text()); by={x['id']:x for x in r}
checks={'benchmark':min(100+2*80,60+3*80),'energy/solar-battery':100*(1+1/(.9*.9)),'energy/hydrogen':200*(10*50+10*2)/1000+10*4,'energy/wind-line':100*max(.9/(2*.5*.9),.45/(1*.5*.9))}
for key,value in checks.items():
 actual=by[key]['objective']; assert abs(value-actual)<.001,(key,value,actual); print(f'PASS {key}: analytical={value:.9f}; RESCO={actual:.9f}')
