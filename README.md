# Manila Rush

Run a street-food cart in a single 3D game. Five customers line up across the counter. Serve the person in front before their patience expires. Each customer who leaves makes way for another.

## Serve an order

1. Drag the requested tray of fish balls, kwek-kwek, isaw or fries onto the cooker. The grate or fry basket appears automatically.
2. Once golden, drag the food from the cooker to the requested bowl of suka, tamis or sili. A golden lift earns ₱10 extra. Three consecutive perfect orders start a ₱5 streak bonus. If you miss the bowl, drag again from the cooker.
3. Drag from the bowl to the customer. Tap their cash within six seconds. Earnings count only after collection.
4. Watch the second customer. Self-serve fish balls and turon cost ₱10. Tap to collect. When someone tries to leave without paying, tap to call them back, then collect.

## Protect the stall

Tap the warning or press F before its bar runs out. Lock the till when a thief approaches, turn down an overheating burner and pull the tarp in a downpour. Missed events cost up to ₱25, ₱10 and ₱15 respectively from current shift sales. Guard the food tray to avoid losing your batch and waiting two seconds for stock. Patience stops draining during warnings. Escape pauses or resumes the shift.

Each shift lasts 60 seconds. Earn ₱60 on Day 1, then progress through Quiapo, Binondo, Ermita, Sampaloc and Intramuros. The target rises by ₱10 per successful day up to ₱180. Miss it and retry the same day. The current day and best completed shift are saved in the browser on this site.

## Run

Use Node 24 and a WebGL 2 browser with graphics acceleration enabled. Install with `npm ci`, then run `npm run dev`. Use `npm test` for game logic checks, `npm run build` for the static site and `npm run offline` to create the single-file edition at `dist/Manila-Rush.html`. A downloaded copy has separate browser storage.

Optional interaction check with Python Playwright and /usr/bin/chromium installed: run `python tests/cart.py` after the offline build. This uses a simulated clock and skips GPU draw calls.
