# App icon & splash artwork

`geom.py` defines the Inventory Pro mark (box, tape, barcode, sparkles) on Android's 108×108
adaptive-icon canvas. `gen.py` turns it into every asset, so they always match:

- Android adaptive icon layers, themed (monochrome) icon and legacy PNGs
- the animated system-splash icon (`res/drawable/splash_icon.xml`)
- iOS `AppIcon.appiconset` PNGs
- `src/components/brandShapes.ts`, used by the animated in-app splash

After editing `geom.py` (shapes or colours), regenerate from the project root:

```bash
python3 scripts/icon/gen.py "$PWD"   # needs Pillow: pip install pillow
```
