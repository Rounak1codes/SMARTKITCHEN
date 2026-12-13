from html import escape
from backend.app.services.brand_assets import get_logo_png_data_uri


def _render_email_shell(title: str, preheader: str, body_html: str) -> str:
    logo_uri = get_logo_png_data_uri("apple-touch-icon.png")
    logo_img = (
        f'<img src="{logo_uri}" width="44" height="44" alt="KitchenIQ" '
        'style="display:block;border-radius:11px;border:0;" />'
        if logo_uri
        else ""
    )
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{escape(title)} — KitchenIQ</title>
</head>
<body style="margin:0;padding:0;background-color:#fbf3e8;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#3b2415;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">{escape(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#fbf3e8;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background-color:#ffffff;border:1px solid #e0c8b8;border-radius:20px;overflow:hidden;box-shadow:0 8px 24px rgba(59,36,21,0.08);">
          <tr>
            <td style="padding:24px 28px;background:linear-gradient(180deg,#fbf3e8 0%,#ffffff 100%);border-bottom:1px solid #f0e3da;">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;padding-right:12px;">{logo_img}</td>
                  <td style="vertical-align:middle;">
                    <div style="font-family:Outfit,'Segoe UI',sans-serif;font-size:22px;font-weight:700;letter-spacing:-0.02em;line-height:1.1;">
                      <span style="color:#3b2415;">Kitchen</span><span style="color:#7c4d2e;font-weight:800;">IQ</span>
                    </div>
                    <div style="font-size:12px;color:#726257;margin-top:2px;">Smart Kitchen Inventory &amp; FEFO Dispatch</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;font-size:14px;line-height:1.6;color:#3b2415;">
              {body_html}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background-color:#faf5f1;border-top:1px solid #f0e3da;font-size:12px;color:#726257;text-align:center;">
              KitchenIQ Institutional Dining Operations • Automated System Notice
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def render_verification_email(recipient_name: str, verify_url: str) -> str:
    safe_name = escape(recipient_name or "Team Member")
    safe_url = escape(verify_url, quote=True)
    body = f"""
      <h2 style="margin:0 0 12px 0;font-size:19px;font-weight:700;color:#3b2415;">Verify your KitchenIQ station account</h2>
      <p style="margin:0 0 16px 0;color:#5c3721;">Hello {safe_name},</p>
      <p style="margin:0 0 22px 0;">Please confirm your institutional email address to activate your KitchenIQ dining operations access.</p>
      <p style="margin:0 0 24px 0;">
        <a href="{safe_url}" style="display:inline-block;padding:12px 24px;background-color:#7c4d2e;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;border-radius:10px;">Verify Email Address</a>
      </p>
      <p style="margin:0;font-size:12px;color:#726257;">If you did not request a station account, you can safely ignore this message.</p>
    """
    return _render_email_shell(
        title="Verify your station account",
        preheader="Confirm your institutional email for KitchenIQ access.",
        body_html=body,
    )


def render_password_reset_email(recipient_name: str, reset_url: str, expires_minutes: int = 15) -> str:
    safe_name = escape(recipient_name or "Team Member")
    safe_url = escape(reset_url, quote=True)
    body = f"""
      <h2 style="margin:0 0 12px 0;font-size:19px;font-weight:700;color:#3b2415;">Reset your KitchenIQ password</h2>
      <p style="margin:0 0 16px 0;color:#5c3721;">Hello {safe_name},</p>
      <p style="margin:0 0 22px 0;">We received a request to reset your station password. This link remains valid for <strong>{expires_minutes} minutes</strong>.</p>
      <p style="margin:0 0 24px 0;">
        <a href="{safe_url}" style="display:inline-block;padding:12px 24px;background-color:#7c4d2e;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;border-radius:10px;">Reset Password</a>
      </p>
      <p style="margin:0;font-size:12px;color:#726257;">If you did not request a password reset, contact your shift administrator immediately.</p>
    """
    return _render_email_shell(
        title="Reset your password",
        preheader="KitchenIQ station password reset instructions.",
        body_html=body,
    )
