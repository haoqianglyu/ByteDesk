# ByteDesk texture credits

Photo and application screenshot credits are in [ASSETS.md](ASSETS.md). R2 object keys, sizes and hashes are recorded in [R2_IMAGES.json](R2_IMAGES.json); the current public image origin is `https://img.haoqianglyu.com`.

## Earth texture attribution

Source: [Solar System Scope — Solar Textures](https://www.solarsystemscope.com/textures/), by INOVE / Solar System Scope.
License: [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).
The publisher describes the Earth textures as composites of geodata, space photography and NASA Blue Marble imagery. These are not a live NASA feed or an official NASA render.

Downloaded 2026-09-08. Four derivatives are hosted in the existing `bytedesk-images` R2 bucket under `wallpapers/earth/`. The repository does not contain the bitmap files. JPEG resampling/encoding was performed for browser delivery; shader lighting, atmosphere, exposure, cloud shadows and rotation are added by ByteDesk.

| R2 object | Original source | Delivery dimensions |
| --- | --- | --- |
| `wallpapers/earth/day-4k.jpg` | https://www.solarsystemscope.com/textures/download/8k_earth_daymap.jpg | 4096 × 2048 |
| `wallpapers/earth/night-4k.jpg` | https://www.solarsystemscope.com/textures/download/8k_earth_nightmap.jpg | 4096 × 2048 |
| `wallpapers/earth/clouds-4k.jpg` | https://www.solarsystemscope.com/textures/download/8k_earth_clouds.jpg | 4096 × 2048 |
| `wallpapers/earth/ocean-2k.jpg` | https://www.solarsystemscope.com/textures/download/2k_earth_specular_map.tif | 2048 × 1024 |

Visible attribution is included on both localized Projects and About pages. `public/scenes/earth.jpg` is a still of this scene. Actual ground/cloud patterns and light are an artistic visualization; the night map is historical, clouds do not represent current weather, and rotation is accelerated.

## Unused objects kept in R2

`wallpapers/campfire/landscape.png` and `wallpapers/campfire/portrait.png` (AI-generated, 2026-09-08) belonged to the removed campfire wallpaper. They stay in the bucket but nothing loads them.
