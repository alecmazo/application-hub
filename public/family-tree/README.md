# Mazo family history

Static family-history site served at `/family-tree/`  
Live: https://alecmazo.github.io/application-hub/family-tree/

The pages read one file, [`data.json`](data.json). To add a longer biography or photographs later, edit that person’s record:

```json
"biography": "Longer life story goes here.",
"photos": [
  {
    "src": "photos/example.jpg",
    "caption": "Who is shown, and what the back of the photo says.",
    "credit": "Mazo family album (courtesy of Anatoly Mazo)"
  }
]
```

Person portraits live in [`photos/people/`](photos/people/), one image for each person on the tree. A placeholder is a period image labeled as having no known photo. Album photographs also live in [`photos/`](photos/).

Living people now have biographies and photographs. The pages stay marked `noindex`.

The GEDCOM download is [`tree.ged`](tree.ged).

These pages include `<meta name="robots" content="noindex">`.

## Family Story

The long-read is [`story.html`](story.html). It renders [`narrative.md`](narrative.md) and credits pictures from [`story-img/manifest.json`](story-img/manifest.json).

Each `[[PHOTO PLACEHOLDER: ...]]` becomes a dashed frame with a `data-placeholder` id, unless [`story-photos.json`](story-photos.json) supplies a photograph. To drop in a family photo:

1. Save the image under `photos/`, for example `photos/mikhail-uniform.jpg`.
2. Add the placeholder id to [`story-photos.json`](story-photos.json):

```json
{
  "mikhail-mazo-in-uniform": {
    "src": "photos/mikhail-uniform.jpg",
    "caption": "Mikhail Mazo in uniform.",
    "credit": "Mazo family album (courtesy of Anatoly Mazo)"
  }
}
```

The id is the placeholder text, lowercased, with spaces and punctuation turned into hyphens. Until a path is added, the page keeps the dashed frame. A family photograph can also be placed in the narrative as `![caption](photos/example.jpg)`.
