# San Rafael Home

Static house dashboard served at `/home/`  
Live: https://alecmazo.github.io/application-hub/home/

Water (Flume), electricity and gas (PG&E), climate (Nest), lights (Govee), and open maintenance issues. The page loads [`data.json`](data.json) at runtime, so a later snapshot can replace that file without a code change.

The public file uses **San Rafael home** in place of the street address. Device IDs, API identifiers, and Nest/Govee hardware addresses are omitted.

## Swap the snapshot

1. Replace `public/home/data.json` with a new snapshot that keeps the same keys: `generated_at`, `timezone`, `address`, `sources`, `water`, `energy`, `nest`, `govee`, `open_issues`.
2. Keep the street address out of the published file, or set `address` to `San Rafael home`.
3. Commit and push. GitHub Pages redeploys from `main`.

## Network slot

A Network section is already in the page. It stays hidden until [`network.json`](network.json) exists next to `data.json`. The published snapshot includes Starlink health, topology, and one row per physical device. Expected shape:

```json
{
  "scanned_at": "ISO-8601",
  "starlink": { "dish": {}, "router": {} },
  "topology": {},
  "devices": [
    {
      "name": "",
      "type": "",
      "ip": "",
      "subnet": "",
      "mac": "",
      "vendor": "",
      "connection": "",
      "confidence": "",
      "source": ""
    }
  ]
}
```

The public page shows names, types, IPs, vendors, connections, and a quiet confirmed/inferred mark. MAC addresses, hardware IDs, and WAN addresses stay out of the published file. Multi-homed devices share a `physical_device_id` and appear once with every IP.
