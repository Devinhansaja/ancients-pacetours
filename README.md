# Kandorva – website

A static Sri Lanka travel website. Plain HTML, CSS and JavaScript, no build step needed.

## Run locally

```powershell
python -m http.server 8124 --bind 127.0.0.1
```

Then open http://localhost:8124

## Before going live

- The enquiry and airport transfer forms are not connected. Nothing is sent.
- Replace the phone / WhatsApp number and office address with Kandorva's own details.
- Check that the `info@kandorva.com` mailbox exists.
- Review the tour, FAQ and article text, and confirm you have the right to use it.

## Notes

- Photos and videos load from [Pexels](https://www.pexels.com), so an internet connection is needed. Fonts load from Google Fonts and the contact page map from Google Maps.
- Colours are defined at the top of `style.css`. Video, menu and form behaviour is in `app.js`.
