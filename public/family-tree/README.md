# Mazo family history

Static family-history site served at `/family-tree/`  
Live: https://alecmazo.github.io/application-hub/family-tree/

The pages read one file, [`data.json`](data.json). To add a longer biography or photographs later, edit that person’s record:

```json
"biography": "Longer life story goes here.",
"photos": ["photos/example.jpg"]
```

Living people must stay limited to names and relationships. Do not add birth dates, health information, street addresses, phone numbers, emails, or certificate images.

A privacy-safe GEDCOM download is [`tree.ged`](tree.ged).

These pages include `<meta name="robots" content="noindex">`.
