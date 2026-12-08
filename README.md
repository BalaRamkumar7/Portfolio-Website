# Bala Ramkumar — Portfolio

My personal portfolio website, which is currently up and running at **[balaramkumar.com](https://balaramkumar.com)**. 

I'm an Honors Statistics & Data Science student at UMass Amherst with a minor in Business. This site brings together my projects, experience, skills and awards, with a bit of who I am off the clock.

## Website

<img width="800" height="500" alt="image" src="https://github.com/user-attachments/assets/a9cf8b43-891d-4432-80c8-b137b22cce0b" />

## Features

- Interactive globe: a hand-drawn canvas globe that shows the distance from your time zone to Harvard, MA, plus views of my path, my travels and the places I want to go next.
- At-a-glance dashboard: the first screen covers my GPA, projects, awards, roles, top tools and highlights.
- Song and quote of the day: these change daily on the backs of the Off the clock cards. The song is picked from my Spotify playlists.
- Ambience player: a pop-up Spotify player in the bottom-right corner with tabs for my playlists.
- Light and dark mode: follows your system setting, with a toggle in the top bar.
- Responsive: works on desktop, tablet and phone.
- Private: your location is only a rough guess from your time zone, and nothing is tracked or stored.

## Built with

- HTML, CSS and JavaScript
- The Canvas API for the globe
- GitHub Pages for hosting, with a custom domain

The design is inspired by [bfcm.shopify.com](https://bfcm.shopify.com).

## Project structure

```
├── index.html    # page content and layout
├── styles.css    # styles, theming and responsive layout
├── script.js     # page interactions, counters and animations
├── globe.js      # interactive globe
├── daily.js      # song and quote of the day
├── music.js      # Spotify ambience player and its playlists
├── songs.js      # song of the day pool (generated)
├── tools/        # update_songs.py refreshes songs.js from the playlists
├── assets/       # project screenshots
└── CNAME         # custom domain for GitHub Pages
```

## Deployment

The site is deployed with GitHub Pages from the `main` branch. Pushing to `main` updates [balaramkumar.com](https://balaramkumar.com) within a minute or two.
