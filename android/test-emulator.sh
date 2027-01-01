#!/usr/bin/env bash
# Instalacja, zgoda, lista z pamięci telefonu, granie, przejście do następnego utworu i granie po wyjściu z programu.
set -euo pipefail
pkg=io.github.jkusa87art.music
adb install -r Music-Android.apk
i=0; for n in Pierwszy Drugi; do i=$((i+1)); ffmpeg -v error -y -f lavfi -i "sine=frequency=$((300*i)):duration=120" -metadata title="$n utwor" -metadata artist="Wykonawca $i" -metadata album="Album" "/tmp/$n.mp3"; done
adb shell mkdir -p /sdcard/Music; adb push /tmp/Pierwszy.mp3 /tmp/Drugi.mp3 /sdcard/Music/ >/dev/null
for n in 1 2 3 4 5 6; do adb shell content call --uri content://media/ --method scan_volume --arg external_primary >/dev/null || true; sleep 3; adb shell content query --uri content://media/external/audio/media --projection title:is_music > /tmp/q.txt || true; [[ $(grep -c utwor /tmp/q.txt) == 2 ]] && break; done
cat /tmp/q.txt
why() { set +eo pipefail; look blad; adb logcat -d -b crash | tail -45 | cut -c1-240; echo ---; adb logcat -d -b events > /tmp/ev.txt; grep "jkusa87art" /tmp/ev.txt | grep -E "wm_|am_" | tail -25 | cut -c1-220; echo ---; adb logcat -d > /tmp/all.txt; grep -E "PakerMusic|chromium *:|FATAL|Force finishing|has died" /tmp/all.txt | tail -30 | cut -c1-240; }
dump() { adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1 || true; adb pull /sdcard/u.xml /tmp/u.xml >/dev/null 2>&1 || true; }
spot() { python3 -I -c '
import re, sys
for m in re.finditer(r"<node [^>]*>", open("/tmp/u.xml", encoding="utf-8").read()):
    s = m.group(0); t = re.search(r" text=\"([^\"]*)\"", s).group(1) + "|" + re.search(r"content-desc=\"([^\"]*)\"", s).group(1)
    if re.search(sys.argv[1], t):
        a = [int(x) for x in re.search(r"bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"", s).groups()]
        if a[2] > a[0] and a[3] > a[1]: print((a[0] + a[2]) // 2, (a[1] + a[3]) // 2); sys.exit(0)
sys.exit(1)' "$1"; }
tap() { for n in $(seq 1 15); do dump; if p=$(spot "$1"); then adb shell input tap $p; return 0; fi; sleep 2; done; echo "Nie widać: $1"; why; exit 1; }
# podgląd ekranu w dzienniku, bo z emulatora nic innego nie zostaje
look() { adb exec-out screencap -p > /tmp/s.png || true; ffmpeg -v error -y -i /tmp/s.png -vf scale=240:-1 -q:v 12 /tmp/s.jpg || true; echo "EKRAN $1 $(base64 -w0 /tmp/s.jpg)"; }
adb logcat -c
adb shell am start -W -n "$pkg/.MainActivity" | grep -q 'Status: ok'
read -r W H < <(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1 | tr 'x' ' ')
at() { adb shell input tap $((W * $1 / 1000)) $((H * $2 / 1000)); } # YouTube Music ciągle się rusza, więc uiautomator nie odczyta wtedy ekranu
plays() { adb shell dumpsys audio | grep -E "AudioPlaybackConfiguration.*state:started" | grep -v SONIFICATION | tail -2 || true; }
# na start YouTube Music w oknie programu: gra bez konta (tylko informacja, bo zależy od serwera Google)
sleep 25; look start; at 451 854; sleep 12; look granie; echo "INFO gra bez logowania: $(plays)"
adb shell input keyevent HOME; sleep 8; echo "INFO po wyjściu z programu: $(plays)"; adb shell am start -W -n "$pkg/.MainActivity" >/dev/null; sleep 4
if adb logcat -d -b crash | grep -Fq "Process: $pkg"; then why; exit 1; fi
at 187 158; sleep 3 # zakładka Utwory
tap '^Songs'; tap '^Allow\|'; sleep 2; tap '(?i)^(allow|while using the app)\|'
for n in $(seq 1 10); do dump; spot '^Drugi utwor' >/dev/null && break; sleep 2; done; sleep 3 # lista ustawia się na nowo po zgodzie
look lista; tap '^Drugi utwor'; sleep 3; look po_dotknieciu
log() { adb logcat -d -s PakerMusic:V > /tmp/m.log; }
for n in $(seq 1 15); do sleep 2; log; grep -q 'Playing m' /tmp/m.log && break; done; cat /tmp/m.log; grep -q 'Playing m' /tmp/m.log || { why; exit 1; }
adb shell input keyevent HOME; sleep 2
adb shell dumpsys activity services "$pkg" > /tmp/s.txt; grep -q 'isForeground=true' /tmp/s.txt || { cat /tmp/s.txt; echo 'Usługa nie działa na pierwszym planie'; exit 1; }
adb shell dumpsys media_session | grep -A12 "$pkg" | grep -E 'state=|description=' | head -4
first=$(grep -o 'Playing m[0-9]*' /tmp/m.log | tail -1); adb shell input keyevent KEYCODE_MEDIA_NEXT
for n in $(seq 1 10); do sleep 2; adb shell dumpsys media_session > /tmp/ms.txt; grep -q 'description=Pierwszy utwor' /tmp/ms.txt && break; done; grep 'description=' /tmp/ms.txt | head; grep -q 'description=Pierwszy utwor' /tmp/ms.txt || { echo 'Nie przeszło do następnego utworu'; exit 1; }
adb shell dumpsys media_session | grep -A14 "$pkg" | grep -Eq 'state=(PlaybackState \{state=)?(PLAYING|3)' || { grep -A14 "$pkg" /tmp/ms.txt; echo 'Nie gra w tle'; exit 1; }
adb shell am start -W -n "$pkg/.MainActivity" >/dev/null; sleep 4; dump; spot '(Drugi|Pierwszy) utwor' >/dev/null
adb logcat -d -b crash > /tmp/c.log; if grep -Fq "Process: $pkg" /tmp/c.log; then cat /tmp/c.log; exit 1; fi
# ekran gaśnie na 40 s; odtwarzacz ma w tym czasie grać dalej
zgaszony() {
  adb shell input keyevent KEYCODE_SLEEP; sleep 40; adb shell dumpsys power | grep -m1 -E 'mWakefulness=' || true
  adb shell dumpsys audio > /tmp/au.txt; adb shell dumpsys media_session | grep -A14 "$pkg" > /tmp/ms.txt || true
  adb shell input keyevent KEYCODE_WAKEUP; adb shell input keyevent 82; sleep 2
  grep -Eq 'state=(PlaybackState \{state=)?(PLAYING|3)' /tmp/ms.txt && grep -E 'AudioPlaybackConfiguration.*state:started' /tmp/au.txt | grep -vq SONIFICATION || { cat /tmp/ms.txt; echo "$1: cisza przy zgaszonym ekranie"; exit 1; }
}
# Audius: utwór z internetu w tym samym odtwarzaczu, także w tle (gdy serwer nie odpowiada, to tylko informacja)
if curl -sf -m 20 'https://api.audius.co/v1/tracks/trending?limit=1&app_name=PakerMusic' -o /dev/null; then
  tap '^Audius'; sleep 12; look audius; adb logcat -c; at 330 333 # muzyka gra i pasek się rusza, więc uiautomator bywa zajęty
  for n in $(seq 1 15); do sleep 2; log; grep -q 'Playing x' /tmp/m.log && break; done; cat /tmp/m.log; grep -q 'Playing x' /tmp/m.log || { look audius_blad; why; exit 1; }
  adb shell input keyevent HOME; sleep 6; adb shell dumpsys media_session | grep -A14 "$pkg" > /tmp/ms.txt; grep -E 'state=|description=' /tmp/ms.txt | head -4
  grep -Eq 'state=(PlaybackState \{state=)?(PLAYING|3)' /tmp/ms.txt || { echo 'Audius nie gra w tle'; exit 1; }; grep -q 'description=null' /tmp/ms.txt && { echo 'Audius: brak tytułu w powiadomieniu'; exit 1; }
  adb logcat -d -b crash > /tmp/c.log; if grep -Fq "Process: $pkg" /tmp/c.log; then cat /tmp/c.log; exit 1; fi; zgaszony Audius; echo 'Audius gra, także w tle i przy zgaszonym ekranie'
else echo '::warning::Audius nie odpowiada'; fi
# Podcasty: prawdziwy odcinek z katalogu na pakersoft.com (dopóki katalogu nie ma, to tylko informacja)
if curl -sfL -m 30 https://pakersoft.com/podcasty/en.json -o /tmp/en.json; then
  # początek nazwy podcastu i odcinka bez znaków, które w zrzucie ekranu są zapisane inaczej
  python3 -I -c '
import json, re
for p in json.load(open("/tmp/en.json", encoding="utf-8"))["p"][:4]:
    a, b = (re.match(r"[A-Za-z0-9 ]{4,}", x) for x in (p["t"], p["e"][0]["t"]))
    if a and b: print(a.group(0).rstrip()); print(b.group(0).rstrip()); break' > /tmp/pod.txt
  show=$(sed -n 1p /tmp/pod.txt); ep=$(sed -n 2p /tmp/pod.txt); [[ -n "$show" && -n "$ep" ]] || { echo 'Brak podcastu do testu'; exit 1; }
  adb shell input keyevent KEYCODE_MEDIA_PAUSE; sleep 2; adb shell am start -W -n "$pkg/.MainActivity" >/dev/null; sleep 4
  tap '^Podcasts'; sleep 8; look podcasty; adb logcat -c; tap "^$show"; sleep 3; look odcinki; tap "^$ep"
  for n in $(seq 1 20); do sleep 2; log; grep -q 'Playing p' /tmp/m.log && break; done; cat /tmp/m.log; grep -q 'Playing p' /tmp/m.log || { look podcast_blad; why; exit 1; }
  adb shell input keyevent HOME; sleep 4; zgaszony Podcast
  adb logcat -d -b crash > /tmp/c.log; if grep -Fq "Process: $pkg" /tmp/c.log; then cat /tmp/c.log; exit 1; fi; echo 'Podcast gra, także w tle i przy zgaszonym ekranie'
else echo '::warning::Brak katalogu podcastów na pakersoft.com, prawdziwych odcinków nie sprawdzono'; fi
echo "Muzyka z telefonu gra, także w tle ($first → następny)"
