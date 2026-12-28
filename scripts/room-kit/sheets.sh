S="$1"; R="$(pwd -W 2>/dev/null || pwd)"
(WAIT=110 sh run.sh "$R/preview.py" "$S/k1.png" bunkA bunkB shelf basket fridge clothes ) >/dev/null &
(WAIT=110 sh run.sh "$R/preview.py" "$S/k2.png" desk1 beanbag shoes slidesA chair gamingchair laptop lamp ) >/dev/null &
(WAIT=110 sh run.sh "$R/preview.py" "$S/k3.png" fan fanrotor pizza clock bag floorplant lampshade camera wateringcan plantstand shoerack curtain ) > /dev/null &
wait; tail -c 2500 "$S/k1.png.txt"; ls -la "$S"/k?.png
