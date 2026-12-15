# Home config format (configs/homes.json is a list of these)

```json
{
  "id": "e47d3c98",                       // SuperSplat scene id (or "penthouse" to override index.html's tour)
  "name": "Mediterranean Villa",          // label on the home picker chip
  "listing": { "title": "...", "facts": ["Indoor pool & spa", "4 bedrooms", "4,200 sq ft"], "price": "$3,250,000" },
  "credit": { "text": "3D scene: <title> by <author>, CC BY 4.0, via SuperSplat", "url": "https://superspl.at/scene/<id>" },
  "scene": { "contentUrl": "https://d28zzqy0iyovbz.cloudfront.net/<id>/v1/lod-meta.json", "rotation": [0, 0, 180] },
  "lap": 38,                              // seconds for one autopilot lap
  "tagRange": 12,                         // optional: tag reach in scene units (default 4.4, i.e. metres for metric scans)
  "path": [                               // Catmull-Rom waypoints
    { "room": "LIVING ROOM", "p": [x, y, z], "t": [x, y, z], "fov": 72, "pace": 1.5 }
  ],                                      // p = camera position, t = look target, fov = push-in (default 80), pace = time weight
  "items": [
    { "name": "Heated indoor pool", "value": 64000, "at": [x, y, z], "only": "POOL HALL" }
  ]                                       // at = pin position ON the piece; only = tag only while that room label shows
}
```

Also add the home to the `FLY` table in scripts/build_tours.py:
`'<id>': {'s': <scene units per metre>, 'y': [<min camera y>, <max camera y>]}` (about floor + 0.35 m to floor + 2.45 m, scaled).

Coordinates are world space after the (0,0,180) rotation, +Y up.
