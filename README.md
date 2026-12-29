# Daybreak

**Your fitness band as a living sky.** Daybreak replaces the VeryFitPro app for ID115-family bands. It is a web page: no install, no account, no cloud.

### [Open Daybreak](https://smitsidapara.github.io/daybreak/)

![The Today screen at dawn, noon, dusk and night](docs/sky.jpg)

The picture is your data. The ring of light around the eclipse is your energy, the stars are last night's sleep, and the mountains are your heart rate since midnight. The colours follow the real time of day.

![Stress, heart rate, sleep and the Eclipse theme](docs/screens.jpg)

*Pictures show sample data.*

## Will my band work?

| Device | Support |
|---|---|
| ID115 Plus HR | Connects and syncs. Used by the author |
| Other ID115 bands, and VeryFitPro bands with Bluetooth service `0AF0` | Experimental. Please [report how it goes](https://github.com/smitsidapara/daybreak/issues/new?template=band-report.yml) |
| Chest straps and bands that broadcast standard heart rate | Live pulse only, on the Heart and Breathe screens. No sleep or history |
| Xiaomi, Amazfit, Fitbit, Garmin, WHOOP, Oura, Apple Watch | Not supported |

The simplest test: if your band used the **VeryFitPro** app, it is worth a try.

## Get started

### 1. Prepare the band

1. Close VeryFitPro, and turn off Bluetooth on any other phone that uses the band. It talks to one device at a time.
2. On iPhone, open **Settings, Bluetooth**. If the band is listed, tap the **i** and choose **Forget This Device**.
3. Charge the band and keep it next to you.

### 2. Open Daybreak in the right browser

| You have | Use |
|---|---|
| iPhone or iPad | [Bluefy](https://apps.apple.com/app/bluefy-web-ble-browser/id1492822055), free. Safari and Chrome on iPhone have no Bluetooth for websites |
| Android | Chrome |
| Windows or Mac | Chrome or Edge |

Then open **https://smitsidapara.github.io/daybreak/**

### 3. Connect

1. Follow the short welcome guide and enter your age, weight and height. Calories, heart zones and load depend on them.
2. Tap **Connect**, choose your band (for example **ID115Plus HR**), and accept if your phone asks to pair.
3. Wait for the sync to finish. Your own data replaces the sample data.

### 4. Every day

- **Sync once a day if you can, and at least once a week.** The band keeps only about 7 days.
- Answer the three-question morning check-in.
- Once a month, use **Band, Data and backup, Copy backup** and paste it somewhere safe.

## What you get

- **Today:** energy through the day, recovery, sleep, stress and activity scores, an effort target that fits your recovery, and one clear piece of advice
- **Sleep:** stages, score, sleep debt, a bedtime for tonight, your rhythm over two weeks
- **Stress:** the day in calm, low, medium and high, the moments that stood out, which hours are usually tense, and guided breathing
- **Heart:** slide a finger along the day or pick an exact time to read your pulse, zoom from a day to an hour, hour-by-hour ranges, resting trend
- **Trends:** 3 months, 1 year, personal bests, and a 7 or 30 day report
- **Journal and weekly plan:** see which habits go with better mornings
- **Band controls:** built-in watch faces, alarms, move reminders, do not disturb, raise to wake, wrist, orientation, find my band
- **Eight themes**, including Living sky and Eclipse

## Something is wrong

| Problem | Try |
|---|---|
| The band isn't in the list | Wake it, repeat step 1 above, turn Bluetooth off and on, then use **Show all devices** |
| It connects, then drops | Keep the page open and the band close. Another phone may be taking it back |
| It disconnects when I reload | Browsers always cut Bluetooth on reload. Daybreak reconnects by itself where the browser remembers the band, otherwise tap **Reconnect** |
| Sleep or heart rate is missing or odd | Turn on automatic heart rate, then report it with your sync log |
| A setting or face does nothing | Your model may not support it. Please report which one |
| The sky feels slow | Turn off **Animations and moving sky** under **Band, Look** |

The sync log is under **Band, Data and backup, Copy full log**. It contains the readings from your last sync, so check that you are happy to post it publicly.

## Privacy

Everything is stored and worked out in your own browser. There is no server, no tracking and no account. GitHub, which hosts the page, can see that your browser loaded it. Deleting the browser or its data deletes your history, which is why backups matter.

## Honest limits

- These are wellness estimates, **not medical measurements**. Don't use them to diagnose anything.
- Energy, recovery and stress are simple, open formulas in [`js/core.js`](js/core.js). They have not been clinically tested.
- Stress comes from pulse alone, because the synced data has no beat-to-beat timing. The band does not report REM sleep.
- Steps use a documented format. The sleep and heart-rate history layouts are still being confirmed on real bands.
- Test an alarm before relying on it. Daybreak never changes the band's firmware, and cannot add new watch faces.

## For developers

No build step and no dependencies. Serve the folder and open it:

    python3 -m http.server 8000

| File | What it does |
|---|---|
| `js/core.js` | Settings, sample data, all the formulas |
| `js/band.js` | Bluetooth: connecting, syncing, decoding, band settings |
| `js/charts.js` | Charts and cards |
| `js/scope.js` | The slide-to-read chart, stress levels and moments |
| `js/sky.js` | The WebGL sky |
| `js/views.js`, `js/app.js` | Screens and actions |

    pip install playwright pillow
    python tests/test_app.py     # runs every screen against a simulated band, needs Chrome
    python tests/shots.py        # remakes the pictures and icon

When you change a file, raise the version in `js/band.js` and `sw.js`. To add a band, add its service and a decoder in `js/band.js` and include a captured sync log for the test. Mark it experimental until an owner confirms it.

## Credits and license

[AGPL-3.0](LICENSE). You may use, change and share it, and changed versions you share or host must stay open under the same license.

Protocol knowledge comes from [Gadgetbridge](https://codeberg.org/Freeyourgadget/Gadgetbridge) (ID115 support by Vadim Kaushan), [francescobianco/id115u](https://github.com/francescobianco/id115u) and [toobur-veryfit-research](https://github.com/d3nd3/toobur-veryfit-research). The display font is [Unbounded](https://github.com/googlefonts/unbounded) under the [SIL Open Font License](docs/unbounded-OFL.txt).

Daybreak is an independent project, not connected to VeryFitPro or any band maker.
