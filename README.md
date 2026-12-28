# Daybreak

A companion web app for ID115 Plus HR fitness bands. It reads the band over Web Bluetooth and shows sleep, heart rate, recovery, a stress estimate, training load, calories and a 7 or 30 day report.

## Use it

1. Close VeryFitPro. The band talks to one app at a time.
2. Open the hosted page in Bluefy (iPhone) or Chrome (Android, Windows, Mac). Safari has no Web Bluetooth.
3. Go to **Band**, fill in your details, then tap **Connect and sync**.

Data stays in that browser. Nothing is uploaded, so use **Copy backup** regularly. Never commit a backup or sync log to this public repository.

## Status

| Data | Source | State |
|---|---|---|
| Steps, distance, activity | `08 03` | Documented format, tested with a simulated band |
| Battery, time, live heart rate | `02 05`, `03 01`, `02 a0` | Documented format, tested with a simulated band |
| Sleep history | `08 04`, `08 06` | Assumed layout, not yet confirmed on a real band |
| Heart rate history | `08 07`, `08 08` | Assumed layout, not yet confirmed on a real band |

Scores are wellness estimates, not medical measurements. Stress is based on pulse, not heart rate variability. The app does not change the band's firmware.

## Test

    pip install playwright
    python tests/test_app.py

The test needs Google Chrome and runs the app against a simulated band.

## Credits

Protocol knowledge comes from [Gadgetbridge](https://codeberg.org/Freeyourgadget/Gadgetbridge) (ID115 support by Vadim Kaushan), [francescobianco/id115u](https://github.com/francescobianco/id115u) and [toobur-veryfit-research](https://github.com/d3nd3/toobur-veryfit-research).
