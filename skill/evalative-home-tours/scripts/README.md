# Tools (env: EVALATIVE_DIR project folder, OUT screenshot folder, URL page to open, W/H viewport, DSF device scale, LIMIT ms)
- build_tours.py <configs.json> [out.html] — build the multi-home page
- realtime.js <id> — full steady-clock lap: every tag with time, end total/count, errors (THE pass/fail test)
- probe-all.js <id> <from-s> <to-s> — every item's tag eligibility over a time window
- probe.js <id> <item-index> <from-s> <to-s> — one item's screen position over a window
- pinshot.js <page-url> <id> <item-index> <t1,t2> — paused screenshots with a ring on the pin
- preview.js id:time [id:time ...] — paused preview frame per home
- homes.js <id> [N] — quick seek-sampled screenshots (framing only; skips tags)
- manual.js <id> — checks "Fly it yourself" height limits and return to autopilot
- phone.js — home picker on iPhone 13 size (no overflow)
