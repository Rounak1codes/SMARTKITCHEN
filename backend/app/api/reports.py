import io
import csv
from datetime import date, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse, HTMLResponse
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.app.core.config import settings
from backend.app.core.database import get_db
from backend.app.models.inventory import Item, Batch
from backend.app.models.transaction import StockTransaction
from backend.app.models.purchase_order import PurchaseOrder
from backend.app.api.deps import require_manager_or_admin
from backend.app.models.user import User
from backend.app.services.brand_assets import get_master_logo_svg

router = APIRouter(prefix="/reports", tags=["Reports & Exports"])

@router.get("/stock/csv")
def export_stock_report_csv(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    today = date.today()
    items = db.query(Item).filter(Item.is_active == True).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["KitchenIQ — Master Stock Valuation & Expiry Report", f"Generated: {today}"])
    writer.writerow([])
    writer.writerow([
        "Item Name", "Category", "Unit", "Usable Stock", "Expired Stock",
        "Cost Per Unit (INR)", "Valuation (INR)", "Supplier", "Storage Bay"
    ])

    for it in items:
        usable = sum(b.quantity for b in it.batches if b.status == "active" and b.quantity > 0 and b.expiry_date >= today)
        expired = sum(b.quantity for b in it.batches if b.status == "active" and b.quantity > 0 and b.expiry_date < today)
        val = usable * it.cost_per_unit
        writer.writerow([
            it.name, it.category, it.unit, round(usable, 1), round(expired, 1),
            it.cost_per_unit, round(val, 2), it.preferred_supplier or "", it.storage_location or ""
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=stock_valuation_{today}.csv"}
    )

@router.get("/wastage/csv")
def export_wastage_report_csv(
    days: int = 60,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    today = date.today()
    since_date = today - timedelta(days=days)
    txs = db.query(StockTransaction).filter(
        StockTransaction.transaction_type == "waste",
        StockTransaction.transaction_date >= since_date
    ).order_by(StockTransaction.transaction_date.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["KitchenIQ — Food Wastage Audit Report", f"Period: Past {days} Days"])
    writer.writerow([])
    writer.writerow(["Date", "Item Name", "Quantity", "Unit", "Unit Cost", "Cost Loss (INR)", "Reason", "Action Notes"])

    for t in txs:
        it = t.item
        writer.writerow([
            t.transaction_date, it.name if it else "", t.quantity, it.unit if it else "",
            t.unit_cost, t.total_cost, t.wastage_reason or "", t.action_notes or ""
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=wastage_report_{today}.csv"}
    )

@router.get("/consumption/csv")
def export_consumption_report_csv(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    today = date.today()
    since_date = today - timedelta(days=days)
    txs = db.query(StockTransaction).filter(
        StockTransaction.transaction_type.in_(["issue_fefo", "issue"]),
        StockTransaction.transaction_date >= since_date
    ).order_by(StockTransaction.transaction_date.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["KitchenIQ — Institutional Consumption Ledger", f"Period: Past {days} Days"])
    writer.writerow([])
    writer.writerow(["Date", "Item Name", "Quantity Used", "Unit", "Meal Type", "Diners Count", "Cost (INR)", "Notes"])

    for t in txs:
        it = t.item
        writer.writerow([
            t.transaction_date, it.name if it else "", t.quantity, it.unit if it else "",
            t.meal_type or "", t.diners_count or "", t.total_cost, t.action_notes or ""
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=consumption_ledger_{today}.csv"}
    )

@router.get("/print-view", response_class=HTMLResponse)
def print_view_report(
    report_type: str = "stock",
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    """Clean printable HTML report with institutional styling."""
    today = date.today()
    if report_type == "stock":
        items = db.query(Item).filter(Item.is_active == True).all()
        rows_html = ""
        total_val = 0.0
        for it in items:
            usable = sum(b.quantity for b in it.batches if b.status == "active" and b.quantity > 0 and b.expiry_date >= today)
            val = usable * it.cost_per_unit
            total_val += val
            rows_html += f"""
            <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">{it.name}</td>
                <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">{it.category.title()}</td>
                <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: right;">{usable:.1f} {it.unit}</td>
                <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: right;">₹{it.cost_per_unit:.2f}</td>
                <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: right;">₹{val:.2f}</td>
            </tr>
            """
        title = "Current Stock Inventory Valuation Report"
        summary_info = f"Total Stock Valuation: <strong>₹{total_val:,.2f}</strong> across {len(items)} registered items."
    else:
        title = "KitchenIQ Summary Audit Report"
        rows_html = "<tr><td colspan='5' style='padding: 12px; text-align: center;'>Select a specific report category.</td></tr>"
        summary_info = "Generated from KitchenIQ System"

    logo_svg = get_master_logo_svg().replace("<svg ", '<svg width="36" height="36" style="display:block;flex-shrink:0;" ', 1)

    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <title>{title} — KitchenIQ</title>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <meta name="theme-color" content="#7c4d2e" />
        <style>
            body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 40px; color: #3b2415; }}
            .header {{ border-bottom: 2px solid #7c4d2e; padding-bottom: 12px; margin-bottom: 24px; display: flex; align-items: center; gap: 12px; }}
            .brand {{ font-size: 24px; font-weight: 700; color: #3b2415; }}
            .brand span {{ color: #7c4d2e; font-weight: 800; }}
            .meta {{ font-size: 13px; color: #726257; margin-top: 2px; }}
            table {{ width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 14px; }}
            th {{ background: #fbf3e8; padding: 10px 8px; text-align: left; border-bottom: 2px solid #e0c8b8; }}
            @media print {{
                body {{ margin: 15mm; color: #000000; }}
                .header {{ border-bottom-color: #000000; }}
                .brand, .brand span {{ color: #000000; }}
                th {{ background: #f3f4f6; }}
                button {{ display: none; }}
            }}
        </style>
    </head>
    <body>
        <div class="header">
            {logo_svg}
            <div>
                <div class="brand">Kitchen<span>IQ</span> — Institutional Dining System</div>
                <div class="meta">{settings.PROJECT_NAME} | Date: {today.strftime('%d %B %Y')}</div>
            </div>
        </div>
        <h2>{title}</h2>
        <p>{summary_info}</p>
        <button onclick="window.print()" style="padding: 8px 16px; background: #7c4d2e; color: white; border: none; border-radius: 6px; cursor: pointer;">Print / Save to PDF</button>
        <table>
            <thead>
                <tr>
                    <th>Item Name</th>
                    <th>Category</th>
                    <th style="text-align: right;">Usable Stock</th>
                    <th style="text-align: right;">Cost / Unit</th>
                    <th style="text-align: right;">Total Valuation</th>
                </tr>
            </thead>
            <tbody>
                {rows_html}
            </tbody>
        </table>
    </body>
    </html>
    """
