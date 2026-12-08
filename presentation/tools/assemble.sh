#!/bin/sh
# Join the three recordings into one 1080p, 30 fps video with matched audio.
#
# Usage: sh presentation/tools/assemble.sh 01_Gaurang_Intro.mp4 02_Aarya_Intro.mp4 03_Tanush_Demo.mp4 \
#          Team15_RAMageddon_Presentation.mp4
#
# Each input may have its own resolution, frame rate and audio format. Every clip is scaled to fit
# 1920x1080 (16:10 screen recordings are first cropped to the centered 16:9 area, which removes the
# bars a slideshow leaves above and below a 16:9 slide), set to 30 fps, and given 48 kHz stereo
# audio at one loudness level, then the clips are joined in the order given.
set -eu
command -v ffmpeg >/dev/null || { echo "ffmpeg is required"; exit 1; }
[ $# -ge 2 ] || { echo "usage: $0 clip1 [clip2 ...] output.mp4"; exit 1; }

n=$(($# - 1))
inputs=""; filters=""; joins=""; i=0
for f in "$@"; do
  [ $i -eq $n ] && { out="$f"; break; }
  [ -f "$f" ] || { echo "missing: $f"; exit 1; }
  if [ -z "$(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$f")" ]; then
    echo "$f has no audio track: re-record with the microphone on."; exit 1
  fi
  wh=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 "$f")
  w=${wh%x*}; h=${wh#*x}
  crop=""
  # 16:10 (for example a MacBook screen): keep the centered 16:9 area.
  if [ $((w * 10)) -eq $((h * 16)) ]; then crop="crop=iw:trunc(iw*9/32)*2,"; fi
  echo "clip $((i + 1)): $f  ${w}x${h}${crop:+ (cropping 16:10 to 16:9)}"
  inputs="$inputs -i \"$f\""
  filters="$filters[$i:v:0]${crop}scale=1920:1080:force_original_aspect_ratio=decrease:flags=lanczos,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x101310,setsar=1,fps=30,format=yuv420p[v$i];"
  filters="$filters[$i:a:0]aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a$i];"
  joins="$joins[v$i][a$i]"
  i=$((i + 1))
done

eval ffmpeg -hide_banner -loglevel error -stats -y $inputs \
  -filter_complex "\"${filters}${joins}concat=n=$n:v=1:a=1[v][a]\"" \
  -map "\"[v]\"" -map "\"[a]\"" \
  -c:v libx264 -preset slow -crf 22 -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 160k -ar 48000 -movflags +faststart "\"$out\""

echo "wrote $out"
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate,sample_rate,channels -of compact=p=0 "$out"
