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

## Family Story

The long-read is [`story.html`](story.html). It renders [`narrative.md`](narrative.md) and credits pictures from [`story-img/manifest.json`](story-img/manifest.json).

Each `[[PHOTO PLACEHOLDER: ...]]` becomes a dashed frame with a `data-placeholder` id. To drop in a family photo:

1. Save the image under `story-img/`, for example `story-img/mikhail-uniform.jpg`.
2. Add the placeholder id and path to [`story-photos.json`](story-photos.json):

```json
{
  "mikhail-mazo-in-uniform": "story-img/mikhail-uniform.jpg"
}
```

The id is the placeholder text, lowercased, with spaces and punctuation turned into hyphens. Until a path is added, the page keeps the dashed frame.
