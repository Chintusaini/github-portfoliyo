# GitHub portfolio

A responsive, no-build portfolio site that fills itself with public GitHub profile and repository data.

## Run it

Open `index.html` in a browser and enter a GitHub username. The page fetches public information from the GitHub REST API; no token or account connection is required. It remembers the selected username in that browser and adds `?user=username` to the address bar so the personalized page can be shared.

## Publish with GitHub Pages

1. Put `index.html`, `style.css`, and `script.js` together at the root of a GitHub repository (or configure Pages to publish this folder).
2. In the repository, open **Settings → Pages** and choose the branch and folder to publish.
3. Open the published site and enter your GitHub username. You can also share a link with `?user=your-username`.

The site displays public profile details and up to twelve non-fork, non-archived repositories. GitHub can rate limit anonymous API requests; if that happens, wait a little and reload.
