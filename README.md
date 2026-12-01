# Happy Birthday Sweety — Interactive Surprise

An interactive 6-section birthday surprise web app featuring a theater curtain candle countdown, a B&W-to-color memory ribbon, a draggable Polaroid & butterfly board, a swipeable digital scrapbook, a 3D starfield photo universe, and an iPhone lock-screen/chat guestbook with optional Firebase realtime sync.

## Folder Structure

```text
.
├── index.html                          # Main application entry point
├── package.json                        # Local dev server scripts
├── README.md                           # Project documentation
├── .gitignore                          # Git ignore rules
├── assets/
│   ├── audio/                          # Optional local audio files
│   └── images/                         # Optional local photos & avatars
└── src/
    ├── styles/
    │   ├── main.css                    # Root variables, resets, typography, scrollbar utilities
    │   ├── animations.css              # Keyframe animations (candle burn, butterflies, vinyl, bubbles, equalizer)
    │   └── sections.css                # Section-specific layouts & interactive card styles
    └── scripts/
        ├── main.js                     # Application bootstrap & resize lifecycle
        ├── config/
        │   └── state.js                # Shared photo gallery, app state, and guestbook wishes store
        ├── utils/
        │   └── helpers.js              # HTML escaping, time/ordinal formatters, modal helpers
        └── modules/
            ├── audioPlayer.js          # Web Audio API ambient synth player
            ├── theaterCountdown.js     # Section 1: theater curtains, candle burn, embers & confetti
            ├── ribbonCarousel.js       # Section 2: loop-de-loop monochrome-to-color ribbon
            ├── polaroidBoard.js        # Section 3: draggable Polaroids & butterfly secret modal
            ├── scrapbook.js            # Section 4: flip-page scrapbook, swipe gestures & photo swap
            ├── spaceUniverse.js        # Section 5: starfield canvas, 3D orbit gallery & lightbox
            ├── iphoneSurprise.js       # Section 6: iPhone lock screen & animated chat sequence
            ├── guestbook.js            # Visitor wishes + Firebase Firestore realtime sync
            └── customizeDrawer.js      # Customization drawer & photo upload handlers
```

## Running Locally

Because the app uses native ES modules (`<script type="module">`), serve it over HTTP rather than opening `index.html` via `file://`:

```bash
# Option 1: Python built-in HTTP server
python -m http.server 5500

# Option 2: Node serve
npx serve .
```

Then open `http://localhost:5500` (or the port shown in your terminal).

## Customizing Photos & State

- Default photos and messages live in `src/scripts/config/state.js`.
- You can also place local images in `assets/images/` and update the URLs in `PHOTO_GALLERY` inside `src/scripts/config/state.js`, or use the in-app **Customize** drawer.
