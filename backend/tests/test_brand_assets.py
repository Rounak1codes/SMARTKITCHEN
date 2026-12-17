from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.services.email_templates import (
    render_verification_email,
    render_password_reset_email,
)


def test_brand_assets_and_docs_routes():
    with TestClient(app) as client:
        docs_res = client.get("/docs")
        assert docs_res.status_code == 200
        assert "/brand/favicon-32.png" in docs_res.text
        assert "/brand/logo.svg" in docs_res.text

        ico_res = client.get("/favicon.ico")
        assert ico_res.status_code == 200
        assert len(ico_res.content) > 0

        svg_res = client.get("/favicon.svg")
        assert svg_res.status_code == 200
        # Forkcast mark: forest tile with a coral "use first" tine
        assert 'fill="#1F5A40"' in svg_res.text
        assert 'fill="#F16C4B"' in svg_res.text
        assert "kiq-brand-grad" not in svg_res.text


def test_email_templates_embed_png_logo_and_escape_html():
    ver_html = render_verification_email("<script>alert(1)</script>", "https://kitcheniq.edu/verify?t=abc")
    assert "data:image/png;base64," in ver_html
    assert "<script>alert(1)</script>" not in ver_html
    assert "&lt;script&gt;alert(1)&lt;/script&gt;" in ver_html
    assert "https://kitcheniq.edu/verify?t=abc" in ver_html

    rst_html = render_password_reset_email("Admin", "https://kitcheniq.edu/reset?t=xyz", expires_minutes=15)
    assert "data:image/png;base64," in rst_html
    assert "15 minutes" in rst_html
    assert "https://kitcheniq.edu/reset?t=xyz" in rst_html
