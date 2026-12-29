#!/usr/bin/env bash
set -euo pipefail

output=${1:?Pass a directory for the generated recordings}
mkdir -p "$output"
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT

say -v Lekha -r 160 -o "$scratch/doctor-fever.aiff" 'आपनार कि शमश्शा होच्छे बोलून। कोतो दिन धोरे जॉर आछे?'
say -v Rishi -r 150 -o "$scratch/patient-fever.aiff" 'Tin din dhore jor aar kashi. Rate matha batha kore.'
say -v Lekha -r 155 -o "$scratch/advice-fever.aiff" 'बेशी कोरे पानी खाबेन। शात दिन पोर आबार आशबेन।'
say -v Lekha -r 155 -o "$scratch/doctor-review.aiff" 'आगेर थेके शाशकोष्टो कोमेछे? आज आपनार रक्तोचाप मापबो।'
say -v Rishi -r 150 -o "$scratch/patient-review.aiff" 'Haan, ekhon bhalo. Yesterday amar headache chilo.'
say -v Lekha -r 155 -o "$scratch/advice-review.aiff" 'आज आमरा रक्तो परीक्खा कोरबो। दु सप्ताह पोर आबार आशबेन।'
say -v Samantha -r 155 -o "$scratch/waiting-room.aiff" 'Please wait just outside. The next appointment will be called soon.'

for scenario in fever review; do
  ffmpeg -v error -y \
    -i "$scratch/doctor-$scenario.aiff" -i "$scratch/patient-$scenario.aiff" -i "$scratch/advice-$scenario.aiff" \
    -filter_complex '[0:a]aresample=16000,aformat=channel_layouts=mono,apad=pad_dur=0.45[a];[1:a]aresample=16000,aformat=channel_layouts=mono,apad=pad_dur=0.45[b];[2:a]aresample=16000,aformat=channel_layouts=mono[c];[a][b][c]concat=n=3:v=0:a=1' \
    "$output/$scenario-clean.wav"
  ffmpeg -v error -y -i "$output/$scenario-clean.wav" -stream_loop -1 -i "$scratch/waiting-room.aiff" \
    -f lavfi -i 'anoisesrc=sample_rate=16000:color=pink:amplitude=0.014:seed=31' \
    -filter_complex '[1:a]aresample=16000,aformat=channel_layouts=mono,lowpass=f=1100,volume=0.055[room];[0:a][room][2:a]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95' \
    -ac 1 -ar 16000 "$output/$scenario-noisy.wav"
done
