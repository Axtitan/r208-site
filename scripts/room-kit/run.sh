#!/bin/sh
# usage: run.sh script.py args...   (the Store build of Blender only starts through its launcher, which returns at once: wait for the log)
B="$LOCALAPPDATA/Microsoft/WindowsApps/blender-launcher.exe"; s="$1"; shift; rm -f "$1.txt"; "$B" --background --factory-startup --python "$s" -- "$@" >/dev/null 2>&1
i=0; while [ ! -f "$1.txt" ] && [ $i -lt ${WAIT:-540} ]; do sleep 1; i=$((i+1)); done; cat "$1.txt" 2>/dev/null || echo "no result after $i s"
