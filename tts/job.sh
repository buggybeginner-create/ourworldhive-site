#!/bin/bash
set -e
sudo apt-get -qq update && sudo apt-get -qq install -y espeak-ng ffmpeg >/dev/null
pip install -q "kokoro>=0.9.4" soundfile "misaki[en]"
python tts/narrate.py
ls -la tts/out/am_echo
