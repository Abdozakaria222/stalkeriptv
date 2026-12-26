#!/usr/bin/env bash
# Test films and channels: a red line on the very edge, a 16 x 9 grid of squares, the corners named, a running clock.
set -euo pipefail
OUT="${1:?folder}"; mkdir -p "$OUT"; cd "$OUT"
F=$(fc-match -f '%{file}' 'DejaVu Sans:bold' 2>/dev/null || true); [ -f "$F" ] || F=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
pat() { # name size rate seconds label
  echo "testsrc2=size=$2:rate=$3:duration=$4,drawgrid=w=iw/16:h=ih/9:t=3:c=white@0.55,drawbox=x=0:y=0:w=iw:h=ih:color=red:t=ih/60,drawtext=fontfile=$F:text='TL':x=w/30:y=h/24:fontsize=h/9:fontcolor=white:box=1:boxcolor=black,drawtext=fontfile=$F:text='TR':x=w-tw-w/30:y=h/24:fontsize=h/9:fontcolor=white:box=1:boxcolor=black,drawtext=fontfile=$F:text='BL':x=w/30:y=h-th-h/24:fontsize=h/9:fontcolor=white:box=1:boxcolor=black,drawtext=fontfile=$F:text='BR':x=w-tw-w/30:y=h-th-h/24:fontsize=h/9:fontcolor=white:box=1:boxcolor=black,drawtext=fontfile=$F:text='$5  %{pts\\:hms}':x=(w-tw)/2:y=(h-th)/2:fontsize=h/11:fontcolor=yellow:box=1:boxcolor=black"
}
X="-hide_banner -loglevel error -y"
A="-f lavfi -i sine=frequency=440:sample_rate=48000"
ffmpeg $X -f lavfi -i "$(pat hd 1920x1080 25 150 'HD 1080')" $A -shortest -c:v libx264 -preset ultrafast -profile:v main -b:v 3500k -maxrate 3500k -bufsize 3500k -g 25 -pix_fmt yuv420p -c:a aac -b:a 96k -f mpegts hd.ts &
ffmpeg $X -f lavfi -i "$(pat uhd 3840x2160 ${UHDFPS:-15} 120 'UHD 2160')" $A -shortest -c:v libx264 -preset ultrafast -b:v 7000k -maxrate 7000k -bufsize 7000k -g 15 -pix_fmt yuv420p -c:a aac -b:a 96k -f mpegts uhd.ts &
wait
ffmpeg $X -f lavfi -i "$(pat sd 720x576 25 150 'SD 4x3')" $A -shortest -vf "setsar=16/15" -c:v libx264 -preset ultrafast -b:v 1500k -maxrate 1500k -bufsize 1500k -g 25 -pix_fmt yuv420p -c:a aac -b:a 96k -f mpegts sd.ts &
printf '1\n00:00:01,000 --> 00:10:00,000\nHello, this is the English subtitle\n' > en.srt; printf '1\n00:00:01,000 --> 00:10:00,000\nأهلاً، دي الترجمة العربي\n' > ar.srt
ffmpeg $X -f lavfi -i "$(pat film 1280x720 24 600 'FILM')" $A -f lavfi -i sine=frequency=880:sample_rate=48000 -i en.srt -i ar.srt -t 600 -map 0:v -map 1:a -map 2:a -map 3:s -map 4:s -metadata:s:a:0 language=ara -metadata:s:a:1 language=eng -metadata:s:s:0 language=eng -metadata:s:s:1 language=ara -c:v libx264 -preset ultrafast -b:v 900k -maxrate 900k -bufsize 900k -g 48 -pix_fmt yuv420p -c:a aac -b:a 64k -c:s srt film.mkv &
wait
ffmpeg $X -i film.mkv -map 0:v -map 0:a -c copy -movflags +faststart film.mp4
ls -la
