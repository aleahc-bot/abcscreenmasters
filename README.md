# ABC Screen Masters website

Static website for ABC Screen Masters (Cape Coral and Southwest Florida). It is plain HTML, CSS and JavaScript, with no build step and nothing to install.

## What's in this folder

- `index.html`: the homepage.
- **Service pages:** 22 pages, such as `screen-enclosures.html` and `pool-enclosures.html`.
- **Service area pages:** `service-areas.html` plus 51 city pages, such as `cape-coral.html` and `alva.html`.
- **Info pages:** `about.html`, `vip-membership.html`, `gallery.html`, `special-offers.html`, `faqs.html`, `reviews.html`, `blog.html` and `contact.html`.
- `assets/images/`: all photos and logos.
- `assets/components/`: the shared header, footer and page templates.
- `assets/js/`: the small script that draws the pages and runs the menus, forms, FAQs and the before-and-after slider.

## Publish on GitHub Pages

1. Create a new repository on GitHub, for example `abcscreenmasters`.
2. Upload everything in this folder to the repository's main branch, including the hidden `.nojekyll` file.
3. In the repository, open **Settings › Pages**, choose **Deploy from a branch**, and select the `main` branch and the `/ (root)` folder.
4. After a minute or two, the site is live at `https://<your-username>.github.io/abcscreenmasters/`.
5. Optional: to use your own domain, add it under **Settings › Pages › Custom domain**.

## Before launch

- **Forms:** the estimate and call-back forms check what visitors type, but they don't send anything yet, because GitHub Pages can't receive form submissions. Connect a form service such as Formspree or Netlify Forms first.
- **Opening the files on your computer:** double-clicking a page works, but some browsers limit local files. For a true preview, use GitHub Pages or a simple local server, for example run `python3 -m http.server` inside this folder and open `http://localhost:8000`.
