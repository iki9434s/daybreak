# Daybreak

A companion web app for ID115 Plus HR fitness bands. It reads the band over Web Bluetooth.

- Sleep, recovery, heart rate, zones, stress estimate, training load, calories
- Your usual range, sleep debt and bedtime planner, journal with patterns, personal bests, recovery calendar, 7 and 30 day reports
- Live workouts and guided breathing with your pulse
- Band controls: built-in watch faces, alarms, move reminders, do not disturb, raise to wake, wrist, orientation, goals, buzz
- Reconnects by itself after a dropout, and after a reload where the browser remembers the band

## Use it

1. Close VeryFitPro. The band talks to one app at a time.
2. Open the hosted page in Bluefy (iPhone) or Chrome (Android, Windows, Mac). Safari has no Web Bluetooth.
3. Go to **Band**, fill in your details, then tap **Connect and sync**.

Data stays in that browser. Nothing is uploaded, so use **Band, Data and backup, Copy backup** regularly. Never commit a backup or sync log to this public repository.

## Status

| Data | Source | State |
|---|---|---|
| Steps, distance, activity | `08 03` | Documented format, tested with a simulated band |
| Battery, time, live heart rate | `02 05`, `03 01`, `02 a0` | Documented format, tested with a simulated band |
| Alarms, buzz, reminders, wrist, orientation, goals | `03 xx`, `05 xx`, `06 04` | Documented on sibling models, not confirmed on ID115 Plus HR |
| Watch face | `03 12` | Documented key for the same protocol family, face numbers unknown |
| Sleep history | `08 04`, `08 06` | Assumed layout, not yet confirmed on a real band |
| Heart rate history | `08 07`, `08 08` | Assumed layout, not yet confirmed on a real band |

Scores are wellness estimates, not medical measurements. Stress is based on pulse, not heart rate variability. The app does not change the band's firmware.

## Code

`js/core.js` data and analysis, `js/band.js` Bluetooth, `js/charts.js` charts, `js/views.js` screens, `js/app.js` actions. No build step. When a file changes, raise the version in `sw.js` and `js/band.js`.

## Test

    pip install playwright
    python tests/test_app.py

The test needs Google Chrome and runs the app against a simulated band.

## Credits

Protocol knowledge comes from [Gadgetbridge](https://codeberg.org/Freeyourgadget/Gadgetbridge) (ID115 support by Vadim Kaushan), [francescobianco/id115u](https://github.com/francescobianco/id115u) and [toobur-veryfit-research](https://github.com/d3nd3/toobur-veryfit-research).
