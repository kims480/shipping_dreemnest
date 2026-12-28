#!/usr/bin/env bash
# Installs the release APK on the running emulator, opens the tracking and login
# screens, and fails if the app crashes or shows neither. Screenshots go to smoke/.
set -euo pipefail
PKG=sa.dreemnest.app
mkdir -p smoke

ui() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb exec-out cat /sdcard/ui.xml; }

wait_for() { # text, screenshot name
  for _ in $(seq 1 30); do
    if ui | grep -q "$1"; then
      sleep 2
      adb exec-out screencap -p > "smoke/$2.png"
      return 0
    fi
    sleep 2
  done
  echo "Did not find '$1' on screen"
  adb exec-out screencap -p > "smoke/$2-failed.png"
  adb logcat -d -t 400 > smoke/logcat.txt
  grep -E "FATAL|AndroidRuntime|ReactNativeJS" smoke/logcat.txt || true
  return 1
}

adb install -r apk/*.apk
adb logcat -c
adb shell am start -W -n "$PKG/.MainActivity"
wait_for "Track" track
adb shell am start -W -a android.intent.action.VIEW -d "dreemnest://login" "$PKG"
wait_for "Password" login
adb shell pidof "$PKG"
if adb logcat -d | grep -q "FATAL EXCEPTION"; then
  adb logcat -d | grep -A30 "FATAL EXCEPTION"
  exit 1
fi
