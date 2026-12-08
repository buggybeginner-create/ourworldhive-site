# Full narration with one Kokoro voice
import json, os, subprocess, numpy as np, soundfile as sf
from kokoro import KPipeline
voice='am_echo'
L=json.load(open('tts/lines.json'))
p=KPipeline(lang_code='a',repo_id='hexgrad/Kokoro-82M')
d=f'tts/out/{voice}';os.makedirs(d,exist_ok=True)
for k,t in L:
    aud=np.concatenate([a for _,_,a in p(t,voice=voice,speed=1.0)])
    sf.write(f'{d}/{k}.wav',aud,24000);print('ok',k,len(aud)/24000)
