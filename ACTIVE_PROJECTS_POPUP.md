# Active projects pop-up (home page)

## Behaviour
- While scrolling down the home page, after "Our Ecosystem" and before "Featured Projects",
  a pop-up shows the "How to Invest in 6 Simple Steps" image.
- It opens once per visit (per browser tab). Reloading the page does not reopen it in the same tab.
- **Explore Active Projects** (the button in the image): closes the pop-up and opens the
  All Projects page (/projects), which lists every project.
- **Close (x)** in the top right: closes the pop-up and scrolls to the featured projects on the
  home page.
- Escape, or clicking outside the image, closes the pop-up without scrolling.

## Where to edit
- Artwork: src/assets/home/active-projects-guide.jpeg (replace with a new image of the same
  4:3 shape; the clickable areas are fixed percentages of the image).
- Clickable areas: src/components/ActiveProjectsIntro/ActiveProjectsIntro.css
  (`.aip-hotspot-explore` and `.aip-hotspot-close`). If the artwork changes, adjust these.
- Trigger position and once-per-visit rule: the sentinel `aip-sentinel` and `INTRO_SESSION_KEY`
  in src/pages/public/home/Home.jsx.
- Messages: `INTRO_MESSAGES` in src/pages/public/home/Home.jsx.
- Contact number in the no-projects message: `+91 7036280364` (in `INTRO_MESSAGES.none`).

## View All Projects link
- The "View All Projects →" link beside Featured Projects opens /projects.
- A gold line stays underneath the link (`.view-all::after` in Home.css).
