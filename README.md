# Ancient Space Tours – website redesign

A static redesign with video sections and scroll animations. Plain HTML, CSS and JavaScript, no build step needed.

## Run locally

```powershell
python -m http.server 8124 --bind 127.0.0.1
```

Then open http://localhost:8124

## Notes

- The enquiry and airport transfer forms are not connected yet. Nothing is sent.
- Photos and videos load from [Pexels](https://www.pexels.com), so an internet connection is needed. Fonts load from Google Fonts and the contact page map from Google Maps.
- Colours are defined at the top of `style.css`. Animations and video behaviour are in `app.js`.
- Business name, logo, text and reviews belong to Ancient Space Tours.
