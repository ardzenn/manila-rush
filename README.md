# Manila Rush

Run a street-food cart in a single 3D game. Five customers line up across the counter. Serve the person in front before their patience expires. Each customer who leaves makes way for another.

## Serve an order

1. Read the speech bubble. Tap the tray or press 1 for fish balls, 2 for kwek-kwek or 3 for isaw.
2. Tap **Lift** while the marker is green. Leaving food on the heat too long burns it and requires a fresh skewer.
3. Tap **Dip** in the green zone for the requested sauce. Timing both steps pays an extra ₱10. Three consecutive perfect orders start a ₱5 streak bonus.
4. Tap the waiting customer, the plate or **Serve** to collect payment. Space also operates the action button.

## Protect the stall

Tap the warning or press F before its bar runs out. Lock the till when a thief approaches, turn down an overheating burner and pull the tarp in a downpour. Missed events cost up to ₱25, ₱10 and ₱15 respectively from current shift sales. Patience stops draining during warnings. Escape pauses or resumes the shift.

Each shift lasts 60 seconds. Earn ₱60 on Day 1, then progress through Quiapo, Binondo, Ermita, Sampaloc and Intramuros. The target rises by ₱10 per successful day up to ₱180. Miss it and retry the same day. The current day and best completed shift are saved in the browser on this site.

## Run

Use Node 24 and a WebGL 2 browser with graphics acceleration enabled. Install with `npm ci`, then run `npm run dev`. Use `npm test` for game logic checks, `npm run build` for the static site and `npm run offline` to create the single-file edition at `dist/Manila-Rush.html`. A downloaded copy has separate browser storage.
