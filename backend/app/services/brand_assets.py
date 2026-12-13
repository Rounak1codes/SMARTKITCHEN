import base64
from pathlib import Path

_REPO_ROOT = Path(__file__).resolve().parents[3]
BRAND_DIR = _REPO_ROOT / "frontend" / "assets" / "brand"

_FALLBACK_LOGO_SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110">'
    '<rect width="110" height="110" rx="26" fill="#7c4d2e"/>'
    '<path d="M30 60H80V72Q80 84 68 84H42Q30 84 30 72Z" fill="#fbf3e8"/>'
    '<rect x="27" y="54" width="56" height="8" rx="4" fill="#fbf3e8"/>'
    '<rect x="19" y="62" width="9" height="5" rx="2.5" fill="#fbf3e8"/>'
    '<rect x="82" y="62" width="9" height="5" rx="2.5" fill="#fbf3e8"/>'
    '<path d="M43 46Q39 40 43 34Q47 28 43 22M55 46Q51 40 55 34Q59 28 55 22M67 46Q63 40 67 34Q71 28 67 22" '
    'fill="none" stroke="#f5af65" stroke-width="4" stroke-linecap="round"/></svg>'
)


def get_master_logo_svg() -> str:
    path = BRAND_DIR / "logo.svg"
    if path.exists():
        return path.read_text(encoding="utf-8")
    return _FALLBACK_LOGO_SVG


def get_logo_png_data_uri(filename: str = "apple-touch-icon.png") -> str:
    path = BRAND_DIR / filename
    if not path.exists():
        path = BRAND_DIR / "favicon-32.png"
    if path.exists():
        encoded = base64.b64encode(path.read_bytes()).decode("ascii")
        return f"data:image/png;base64,{encoded}"
    return ""
