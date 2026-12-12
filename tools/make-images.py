"""Regenerates static/og.png and static/apple-touch-icon.png (needs Python Playwright)."""
import pathlib
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
GRID = '<g fill="#5B8CFF"><rect x="1" y="1" width="6" height="6"/><rect x="8" y="1" width="6" height="6" opacity=".45"/><rect x="15" y="1" width="6" height="6" opacity=".2"/><rect x="1" y="8" width="6" height="6" opacity=".45"/><rect x="8" y="8" width="6" height="6"/><rect x="15" y="8" width="6" height="6" opacity=".45"/><rect x="1" y="15" width="6" height="6" opacity=".2"/><rect x="8" y="15" width="6" height="6" opacity=".45"/><rect x="15" y="15" width="6" height="6"/></g>'

og = f"""<html><body style="margin:0;width:1200px;height:630px;background:#0A0E19;color:#E7EBF7;font-family:'Sora','Helvetica Neue',Arial,sans-serif;position:relative;overflow:hidden">
<div style="position:absolute;inset:0;background-image:linear-gradient(#232C47 1px,transparent 1px),linear-gradient(90deg,#232C47 1px,transparent 1px);background-size:48px 48px;opacity:.55"></div>
<div style="position:absolute;left:80px;top:72px;display:flex;align-items:center;gap:18px">
<svg viewBox="0 0 22 22" width="56" height="56">{GRID}</svg>
<div style="font-size:38px;font-weight:800;letter-spacing:-0.01em">Parameter Count</div></div>
<div style="position:absolute;left:80px;top:230px;width:900px;font-size:84px;font-weight:800;line-height:1.02;letter-spacing:-0.035em">What AI can do now, and how it works.</div>
<div style="position:absolute;left:80px;bottom:72px;font-family:'JetBrains Mono',Menlo,monospace;font-size:26px;color:#8C97B5"><span style="color:#C6F24E">$</span> parameter-count --latest</div>
<div style="position:absolute;left:0;right:0;top:0;height:8px;background:#5B8CFF"></div>
</body></html>"""

icon = f"""<html><body style="margin:0;width:180px;height:180px;background:#0A0E19;display:flex;align-items:center;justify-content:center">
<svg viewBox="0 0 22 22" width="104" height="104">{GRID}</svg></body></html>"""

with sync_playwright() as p:
    b = p.chromium.launch()
    for html, size, name in [(og, (1200, 630), "og.png"), (icon, (180, 180), "apple-touch-icon.png")]:
        page = b.new_page(viewport={"width": size[0], "height": size[1]})
        page.set_content(html)
        page.screenshot(path=str(root / "static" / name))
    b.close()
print("done")
