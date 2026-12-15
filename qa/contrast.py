"""Calculate WCAG contrast for the Bagdad Curtains & Decorations palette and each action surface."""

from pathlib import Path
import re

site = Path(__file__).resolve().parents[1]
root = re.search(r":root\s*\{([^}]+)", (site / "site.css").read_text())[1]
colors = dict(re.findall(r"--([\w-]+):\s*(#[\da-fA-F]{6})\s*;", root))

for key, r, g, b in re.findall(r"--([\w-]+):\s*rgb\((\d+) (\d+) (\d+)\)", root):
    colors[key] = "#%02X%02X%02X" % (int(r), int(g), int(b))


def luminance(hex_value):
    rgb = [int(hex_value[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    linear = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in rgb]
    return sum(v * w for v, w in zip(linear, (0.2126, 0.7152, 0.0722)))


required=dict(chalk='#F6F5F1',mist='#E9ECE8',sage='#DEE4DD',bottle='#1F3A30',copper='#A4683F',clay='#C9A48C',ink='#17241E',deep='#7A4726',slate='#4B5550',pale='#EBCDB6')
assert all(colors.get(k)==v for k,v in required.items())
pairs=[(token,token,'chalk mist sage',4.5) for token in ('ink','slate','deep','bottle')]+[
    ('Action','chalk','bottle ink deep',4.5),('Light accent','pale','bottle',4.5)]
rows = [
    "# Bagdad Curtains & Decorations palette contrast",
    "",
    "| Element | FG | BG | Ratio | Needs | Pass |",
    "|---|---|---|---:|---:|---|",
]
failed = False
lowest = (float("inf"), "", "")
for role, fg, surfaces, needs in pairs:
    for bg in surfaces.split():
        low, high = sorted(map(luminance, (colors[fg], colors[bg])))
        ratio = (high + 0.05) / (low + 0.05)
        lowest = min(lowest, (ratio, fg, bg))
        failed |= ratio < needs
        rows.append(
            f"| {role} | {fg} {colors[fg]} | {bg} {colors[bg]} | {ratio:.2f}:1 | {needs}:1 | {'Yes' if ratio >= needs else 'No'} |"
        )
names=dict(chalk='chalk white',mist='cool mist',sage='pale sage',bottle='deep bottle green',ink='ink green',deep='deep copper')
ratio, fg, bg = lowest
rows += ["", f"Lowest specified text pair: {names.get(fg,fg)} on {names.get(bg,bg)}, {ratio:.2f}:1."]
(site / "contrast.md").write_text("\n".join(rows) + "\n")
print("\n".join(rows))
raise SystemExit(int(failed))
