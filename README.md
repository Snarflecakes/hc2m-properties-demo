# HC2M Properties showcase

A 16-page estate agency demo for Coatbridge and North Lanarkshire. All website files, images and fonts are in `docs/`. Sample listings and forms support client review. Enquiries and bookings are simulated.

## Publish on GitHub Pages

Push the repository to GitHub. Open **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/docs**, and save. When deployment completes, use **Visit site** to open the client link. The demo requests that search engines exclude its pages.

## Preview locally

Run `python -m http.server 8000 --directory docs` and open http://localhost:8000/.

To change the shared navigation, edit `scripts/sync-navigation.py` and run `python scripts/sync-navigation.py`.
