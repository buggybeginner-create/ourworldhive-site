# Voice samples with Kokoro-82M (Apache-2.0), to pick a natural voice for the My Diary video
import soundfile as sf, os, subprocess, numpy as np
from kokoro import KPipeline
T="Meet My Diary. Your notes, tasks, reminders and team updates, all in one smart diary. Never miss a deadline: set an alarm, and it rings even when the app is closed."
V={'a':['af_heart','af_bella','af_nicole','af_sarah','af_nova','af_sky','am_michael','am_fenrir','am_puck','am_echo','am_eric','am_liam'],
   'b':['bf_emma','bf_isabella','bf_alice','bm_george','bm_fable','bm_daniel','bm_lewis']}
os.makedirs('tts/samples',exist_ok=True)
for lang,vs in V.items():
    p=KPipeline(lang_code=lang,repo_id='hexgrad/Kokoro-82M')
    for v in vs:
        try:
            aud=np.concatenate([a for _,_,a in p(T,voice=v,speed=1.0)])
            sf.write(f'tts/samples/{v}.wav',aud,24000)
            subprocess.run(['ffmpeg','-y','-v','error','-i',f'tts/samples/{v}.wav','-b:a','96k',f'tts/samples/{v}.mp3'],check=True);os.remove(f'tts/samples/{v}.wav')
            print('ok',v)
        except Exception as e: print('fail',v,e)
# Indian voices (Hindi model voices) reading English
try:
    p=KPipeline(lang_code='a',repo_id='hexgrad/Kokoro-82M')
    for v in ['hf_alpha','hf_beta','hm_omega','hm_psi']:
        aud=np.concatenate([a for _,_,a in p(T,voice=v,speed=1.0)])
        sf.write(f'tts/samples/{v}.wav',aud,24000)
        subprocess.run(['ffmpeg','-y','-v','error','-i',f'tts/samples/{v}.wav','-b:a','96k',f'tts/samples/{v}.mp3'],check=True);os.remove(f'tts/samples/{v}.wav')
        print('ok',v)
except Exception as e: print('fail indian',e)
