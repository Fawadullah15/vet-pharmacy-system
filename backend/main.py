import sys
import os
import subprocess
import hashlib
import hmac
import json
from datetime import date, datetime, timedelta

if sys.stdout is None:
    sys.stdout = open(os.devnull, "w")
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w")

from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from database import engine, Base, get_db, DB_PATH, application_path
import models, schemas
import uvicorn
import shutil
import time
import threading

models.Base.metadata.create_all(bind=engine)

# ─── License / Hardware Binding ─────────────────────────────────────────────

# SECRET SALT — keep this private, never share it!
_LICENSE_SALT = "PM-SECRET-SALT-2026-XK9"

LICENSE_FILE = os.path.join(application_path, "license.key")

_cached_machine_id = None

def _get_machine_id() -> str:
    """Return a stable, unique ID based on the motherboard UUID."""
    global _cached_machine_id
    if _cached_machine_id is not None:
        return _cached_machine_id
        
    try:
        # CREATE_NO_WINDOW = 0x08000000 to prevent terminal flashing on Windows
        out = subprocess.check_output(
            ["wmic", "csproduct", "get", "uuid"],
            stderr=subprocess.DEVNULL,
            timeout=5,
            creationflags=0x08000000
        ).decode(errors="ignore")
        lines = [l.strip() for l in out.splitlines() if l.strip() and l.strip().upper() != "UUID"]
        raw = lines[0] if lines else "UNKNOWN"
    except Exception:
        raw = "UNKNOWN"
    # Hash to a fixed 16-char uppercase hex fingerprint
    h = hashlib.sha256(raw.encode()).hexdigest().upper()[:16]
    _cached_machine_id = f"{h[:4]}-{h[4:8]}-{h[8:12]}-{h[12:16]}"
    return _cached_machine_id


def _make_license_key(machine_id: str) -> str:
    """Derive the expected license key for a given machine ID."""
    raw = hmac.new(
        _LICENSE_SALT.encode(),
        machine_id.replace("-", "").encode(),
        hashlib.sha256,
    ).hexdigest().upper()[:16]
    return f"{raw[:4]}-{raw[4:8]}-{raw[8:12]}-{raw[12:16]}"


def _is_license_valid() -> bool:
    """Return True if a valid license.key file exists for this machine."""
    if not os.path.exists(LICENSE_FILE):
        return False
    try:
        with open(LICENSE_FILE, "r") as f:
            data = json.load(f)
        stored_machine = data.get("machine_id", "")
        stored_key    = data.get("license_key", "")
        current_id    = _get_machine_id()
        expected_key  = _make_license_key(current_id)
        return (
            stored_machine == current_id
            and hmac.compare_digest(stored_key.upper(), expected_key.upper())
        )
    except Exception:
        return False


# ─── Trial Timer ─────────────────────────────────────────────────────────────

# ╔══════════════════════════════════════════════════════════╗
# ║  CHANGE THIS NUMBER to set how many days the trial lasts ║
# ║  e.g.  TRIAL_DAYS = 3   →  3-day trial                  ║
# ║        TRIAL_DAYS = 30  →  30-day trial                  ║
# ╚══════════════════════════════════════════════════════════╝
TRIAL_DAYS = 5

TRIAL_FILE = os.path.join(application_path, "trial.dat")


def _get_trial_info() -> dict:
    """
    Returns a dict with:
      - first_launch : date string (YYYY-MM-DD)
      - days_used    : int  (how many days since first launch)
      - days_left    : int  (how many days remain, 0 = expired)
      - expired      : bool
    Records first launch date if not already stored.
    """
    today = date.today()

    if os.path.exists(TRIAL_FILE):
        try:
            with open(TRIAL_FILE, "r") as f:
                data = json.load(f)
            # Tamper-check: verify the stored HMAC
            stored_date = data.get("first_launch", "")
            stored_mac  = data.get("mac", "")
            expected_mac = hmac.new(
                _LICENSE_SALT.encode(), stored_date.encode(), hashlib.sha256
            ).hexdigest()
            if not hmac.compare_digest(stored_mac, expected_mac):
                # File was tampered — treat as expired immediately
                days_left = 0
            else:
                first = datetime.strptime(stored_date, "%Y-%m-%d").date()
                days_used = (today - first).days
                days_left = max(0, TRIAL_DAYS - days_used)
        except Exception:
            days_left = 0
            stored_date = str(today)
    else:
        # First ever launch — record today
        stored_date = str(today)
        mac = hmac.new(
            _LICENSE_SALT.encode(), stored_date.encode(), hashlib.sha256
        ).hexdigest()
        with open(TRIAL_FILE, "w") as f:
            json.dump({"first_launch": stored_date, "mac": mac}, f)
        days_left = TRIAL_DAYS

    return {
        "first_launch": stored_date,
        "days_used": TRIAL_DAYS - days_left,
        "days_left": days_left,
        "trial_days": TRIAL_DAYS,
        "expired": days_left <= 0,
    }


def _is_trial_active() -> bool:
    """Return True if the trial has NOT yet expired."""
    return not _get_trial_info()["expired"]

app = FastAPI(title="Pharmacy Manager API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── License + Trial Middleware ─────────────────────────────────────────────
EXEMPT_PATHS = {"/", "/api/activate", "/api/machine-id", "/api/trial-status"}

@app.middleware("http")
async def license_guard(request: Request, call_next):
    path = request.url.path
    # Allow static assets and exempted API routes through
    if not path.startswith("/api/") or path in EXEMPT_PATHS:
        return await call_next(request)
    # A fully paid license bypasses all trial restrictions
    if _is_license_valid():
        return await call_next(request)
    # No license — check if trial is still active
    if _is_trial_active():
        return await call_next(request)
    # Trial expired and not licensed
    trial = _get_trial_info()
    return JSONResponse(
        status_code=403,
        content={
            "detail": "TRIAL_EXPIRED",
            "machine_id": _get_machine_id(),
            "trial": trial,
        },
    )

# ─── License / Activation Endpoints ─────────────────────────────────────────

@app.get("/api/machine-id")
def get_machine_id():
    machine_id = _get_machine_id()
    return {"machine_id": machine_id, "activated": _is_license_valid()}

@app.get("/api/trial-status")
def get_trial_status():
    trial = _get_trial_info()
    return {
        **trial,
        "licensed": _is_license_valid(),
        "machine_id": _get_machine_id(),
    }

@app.post("/api/activate")
def activate_license(payload: dict):
    key = str(payload.get("license_key", "")).strip().upper()
    machine_id = _get_machine_id()
    expected   = _make_license_key(machine_id)
    if not hmac.compare_digest(key.replace("-", ""), expected.replace("-", "")):
        raise HTTPException(status_code=400, detail="Invalid license key. Please check and try again.")
    with open(LICENSE_FILE, "w") as f:
        json.dump({"machine_id": machine_id, "license_key": key}, f)
    return {"ok": True, "message": "License activated successfully!"}

# --- Serve React Frontend ---
if getattr(sys, 'frozen', False):
    bundle_dir = getattr(sys, '_MEIPASS', application_path)
else:
    bundle_dir = os.path.dirname(os.path.abspath(__file__))

static_dir = os.path.join(bundle_dir, "static")
if os.path.isdir(static_dir):
    app.mount("/assets", StaticFiles(directory=os.path.join(static_dir, "assets")), name="assets")

    @app.get("/", response_class=FileResponse, include_in_schema=False)
    def serve_root():
        return os.path.join(static_dir, "index.html")

# --- Medicines ---

@app.get("/api/medicines", response_model=list[schemas.MedicineResponse])
def get_medicines(db: Session = Depends(get_db)):
    return db.query(models.Medicine).all()

@app.post("/api/medicines", response_model=schemas.MedicineResponse)
def create_medicine(medicine: schemas.MedicineCreate, db: Session = Depends(get_db)):
    db_med = models.Medicine(**medicine.dict())
    db.add(db_med); db.commit(); db.refresh(db_med)
    return db_med

@app.put("/api/medicines/{medicine_id}", response_model=schemas.MedicineResponse)
def update_medicine(medicine_id: int, medicine: schemas.MedicineCreate, db: Session = Depends(get_db)):
    db_med = db.query(models.Medicine).filter(models.Medicine.id == medicine_id).first()
    if not db_med: raise HTTPException(404, "Medicine not found")
    for k, v in medicine.dict().items(): setattr(db_med, k, v)
    db.commit(); db.refresh(db_med)
    return db_med

@app.delete("/api/medicines/{medicine_id}")
def delete_medicine(medicine_id: int, db: Session = Depends(get_db)):
    db_med = db.query(models.Medicine).filter(models.Medicine.id == medicine_id).first()
    if not db_med: raise HTTPException(404, "Medicine not found")
    db.delete(db_med); db.commit()
    return {"ok": True}

# --- Sales ---

@app.post("/api/sales", response_model=schemas.SaleResponse)
def create_sale(sale: schemas.SaleCreate, db: Session = Depends(get_db)):
    subtotal = 0.0
    validated = []
    for item in sale.items:
        med = db.query(models.Medicine).filter(models.Medicine.id == item.medicine_id).first()
        if not med: raise HTTPException(404, f"Medicine {item.medicine_id} not found")
        if med.stock_quantity < item.quantity: raise HTTPException(400, f"Insufficient stock for {med.name}")
        item_total = item.unit_price * item.quantity
        subtotal += item_total
        validated.append((item, med, item_total))

    tax_amount = (subtotal - sale.discount) * 0.05
    grand_total = subtotal - sale.discount + tax_amount

    db_sale = models.Sale(
        customer_id=sale.customer_id,
        total_amount=subtotal, discount=sale.discount,
        tax=tax_amount, grand_total=grand_total,
        payment_method=sale.payment_method,
    )
    db.add(db_sale); db.commit(); db.refresh(db_sale)

    for item, med, item_total in validated:
        db.add(models.SaleItem(
            sale_id=db_sale.id, medicine_id=item.medicine_id,
            quantity=item.quantity, unit_price=item.unit_price, total_price=item_total
        ))
        med.stock_quantity -= item.quantity

    db_payment = models.Payment(
        payment_type="Sale Payment",
        amount=grand_total,
        payment_method=sale.payment_method,
        reference_id=db_sale.id,
        notes=f"Invoice payment for sale #{db_sale.id}"
    )
    db.add(db_payment)
    db.commit(); db.refresh(db_sale)
    return db_sale

@app.get("/api/sales", response_model=list[schemas.SaleDetailedResponse])
def get_sales(db: Session = Depends(get_db)):
    return db.query(models.Sale).order_by(models.Sale.created_at.desc()).all()

# --- Customers ---

@app.get("/api/customers", response_model=list[schemas.CustomerResponse])
def get_customers(db: Session = Depends(get_db)):
    return db.query(models.Customer).all()

@app.post("/api/customers", response_model=schemas.CustomerResponse)
def create_customer(customer: schemas.CustomerCreate, db: Session = Depends(get_db)):
    db_c = models.Customer(**customer.dict())
    db.add(db_c); db.commit(); db.refresh(db_c)
    return db_c

@app.put("/api/customers/{customer_id}", response_model=schemas.CustomerResponse)
def update_customer(customer_id: int, customer: schemas.CustomerCreate, db: Session = Depends(get_db)):
    db_c = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
    if not db_c: raise HTTPException(404, "Customer not found")
    old_balance = db_c.credit_balance
    new_balance = customer.credit_balance
    for k, v in customer.dict().items(): setattr(db_c, k, v)
    if new_balance < old_balance:
        payment_amount = old_balance - new_balance
        db.add(models.Payment(
            payment_type="Customer Due Payment",
            amount=payment_amount,
            payment_method="Cash",
            reference_id=db_c.id,
            notes=f"Credit clearance for customer {db_c.name}"
        ))
    db.commit(); db.refresh(db_c)
    return db_c

@app.post("/api/customers/{customer_id}/pay-due")
def customer_pay_due(customer_id: int, payload: dict, db: Session = Depends(get_db)):
    db_c = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
    if not db_c: raise HTTPException(404, "Customer not found")
    amount = float(payload.get("amount", 0))
    method = str(payload.get("payment_method", "Cash"))
    notes = str(payload.get("notes", ""))
    if amount <= 0: raise HTTPException(400, "Invalid payment amount")
    db_c.credit_balance = max(0.0, db_c.credit_balance - amount)
    db.add(models.Payment(
        payment_type="Customer Due Payment",
        amount=amount,
        payment_method=method,
        reference_id=db_c.id,
        notes=notes or f"Outstanding payment for {db_c.name}"
    ))
    db.commit()
    return {"ok": True, "new_balance": db_c.credit_balance}

@app.delete("/api/customers/{customer_id}")
def delete_customer(customer_id: int, db: Session = Depends(get_db)):
    db_c = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
    if not db_c: raise HTTPException(404, "Customer not found")
    db.delete(db_c); db.commit()
    return {"ok": True}

# --- Suppliers ---

@app.get("/api/suppliers", response_model=list[schemas.SupplierResponse])
def get_suppliers(db: Session = Depends(get_db)):
    return db.query(models.Supplier).all()

@app.post("/api/suppliers", response_model=schemas.SupplierResponse)
def create_supplier(supplier: schemas.SupplierCreate, db: Session = Depends(get_db)):
    db_s = models.Supplier(**supplier.dict())
    db.add(db_s); db.commit(); db.refresh(db_s)
    return db_s

@app.put("/api/suppliers/{supplier_id}", response_model=schemas.SupplierResponse)
def update_supplier(supplier_id: int, supplier: schemas.SupplierCreate, db: Session = Depends(get_db)):
    db_s = db.query(models.Supplier).filter(models.Supplier.id == supplier_id).first()
    if not db_s: raise HTTPException(404, "Supplier not found")
    for k, v in supplier.dict().items(): setattr(db_s, k, v)
    db.commit(); db.refresh(db_s)
    return db_s

@app.delete("/api/suppliers/{supplier_id}")
def delete_supplier(supplier_id: int, db: Session = Depends(get_db)):
    db_s = db.query(models.Supplier).filter(models.Supplier.id == supplier_id).first()
    if not db_s: raise HTTPException(404, "Supplier not found")
    db.delete(db_s); db.commit()
    return {"ok": True}

# --- Purchases ---

@app.get("/api/purchases", response_model=list[schemas.PurchaseResponse])
def get_purchases(db: Session = Depends(get_db)):
    return db.query(models.Purchase).order_by(models.Purchase.created_at.desc()).all()

@app.post("/api/purchases", response_model=schemas.PurchaseResponse)
def create_purchase(purchase: schemas.PurchaseCreate, db: Session = Depends(get_db)):
    total = sum(item.unit_cost * item.quantity for item in purchase.items)
    db_p = models.Purchase(
        supplier_id=purchase.supplier_id,
        total_amount=total,
        amount_paid=purchase.amount_paid,
        payment_method=purchase.payment_method,
        status=purchase.status,
        notes=purchase.notes,
    )
    db.add(db_p); db.commit(); db.refresh(db_p)
    for item in purchase.items:
        db.add(models.PurchaseItem(
            purchase_id=db_p.id, medicine_id=item.medicine_id,
            quantity=item.quantity, unit_cost=item.unit_cost,
            total_cost=item.unit_cost * item.quantity,
        ))
        med = db.query(models.Medicine).filter(models.Medicine.id == item.medicine_id).first()
        if med:
            med.stock_quantity += item.quantity
            med.purchase_price = item.unit_cost
    if purchase.amount_paid > 0:
        db.add(models.Payment(
            payment_type="Purchase Payment",
            amount=purchase.amount_paid,
            payment_method=purchase.payment_method,
            reference_id=db_p.id,
            notes=f"Outbound payment for purchase order #{db_p.id}"
        ))
    db.commit(); db.refresh(db_p)
    return db_p

@app.delete("/api/purchases/{purchase_id}")
def delete_purchase(purchase_id: int, db: Session = Depends(get_db)):
    db_p = db.query(models.Purchase).filter(models.Purchase.id == purchase_id).first()
    if not db_p: raise HTTPException(404, "Purchase not found")
    db.delete(db_p); db.commit()
    return {"ok": True}

# --- Payments ---

@app.get("/api/payments", response_model=list[schemas.PaymentResponse])
def get_payments(db: Session = Depends(get_db)):
    return db.query(models.Payment).order_by(models.Payment.created_at.desc()).all()

# --- Dashboard ---

@app.get("/api/dashboard/stats", response_model=schemas.DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)):
    today = date.today()
    today_str = today.strftime("%Y-%m-%d")
    sales_all = db.query(models.Sale).all()
    sales_today = [s for s in sales_all if str(s.created_at).startswith(today_str)]
    total_sales = sum(s.grand_total for s in sales_today)
    total_profit = 0.0
    for s in sales_today:
        for item in s.items:
            med = db.query(models.Medicine).filter(models.Medicine.id == item.medicine_id).first()
            if med: total_profit += (item.unit_price - med.purchase_price) * item.quantity
    medicines_count = db.query(models.Medicine).count()
    low_stock_count = db.query(models.Medicine).filter(
        models.Medicine.stock_quantity <= models.Medicine.min_stock
    ).count()
    total_customers = db.query(models.Customer).count()
    pending_dues = sum(c.credit_balance for c in db.query(models.Customer).all() if c.credit_balance > 0)
    chart_data = []
    for i in range(29, -1, -1):
        d = today - timedelta(days=i)
        d_str = d.strftime("%Y-%m-%d")
        day_sales = [s for s in sales_all if str(s.created_at).startswith(d_str)]
        d_sales_total = sum(s.grand_total for s in day_sales)
        d_profit = 0.0
        for s in day_sales:
            for item in s.items:
                med = db.query(models.Medicine).filter(models.Medicine.id == item.medicine_id).first()
                if med: d_profit += (item.unit_price - med.purchase_price) * item.quantity
        chart_data.append(schemas.ChartDataPoint(label=d.strftime("%d %b"), sales=d_sales_total, profit=d_profit))
    categories = {}
    for med in db.query(models.Medicine).all():
        t = med.medicine_type or "Other"
        categories[t] = categories.get(t, 0) + 1
    if not categories:
        categories = {"Tablets": 0, "Injections": 0, "Syrups": 0}
    return schemas.DashboardStats(
        today_sales=total_sales, today_profit=total_profit,
        medicines_in_stock=medicines_count, low_stock_alerts=low_stock_count,
        total_customers=total_customers, pending_dues=pending_dues,
        chart_data=chart_data, category_data=categories,
    )

# --- Analytics ---

@app.get("/api/analytics")
def get_analytics(db: Session = Depends(get_db)):
    today = date.today()
    sales_all = db.query(models.Sale).all()
    data = []
    for i in range(29, -1, -1):
        d = today - timedelta(days=i)
        d_str = d.strftime("%Y-%m-%d")
        day_sales = [s for s in sales_all if str(s.created_at).startswith(d_str)]
        revenue = sum(s.grand_total for s in day_sales)
        profit = 0.0
        for s in day_sales:
            for item in s.items:
                med = db.query(models.Medicine).filter(models.Medicine.id == item.medicine_id).first()
                if med: profit += (item.unit_price - med.purchase_price) * item.quantity
        data.append({"date": d.strftime("%d %b"), "revenue": revenue, "profit": profit, "orders": len(day_sales)})
    return data

# --- Settings ---

@app.get("/api/settings", response_model=list[schemas.SettingResponse])
def get_settings(db: Session = Depends(get_db)):
    return db.query(models.Setting).all()

@app.post("/api/settings")
def save_settings(settings: dict, db: Session = Depends(get_db)):
    for key, value in settings.items():
        db_s = db.query(models.Setting).filter(models.Setting.key == key).first()
        if db_s:
            db_s.value = str(value)
        else:
            db.add(models.Setting(key=key, value=str(value)))
    db.commit()
    return {"ok": True}

# --- Backup & Restore ---

@app.post("/api/backup")
def backup_database():
    backup_dir = os.path.join(application_path, "backups")
    os.makedirs(backup_dir, exist_ok=True)
    timestamp = time.strftime("%Y%m%d-%H%M%S")
    filename = f"vet_pharmacy_backup_{timestamp}.bak"
    backup_path = os.path.join(backup_dir, filename)
    try:
        shutil.copy2(DB_PATH, backup_path)
        return FileResponse(
            path=backup_path, filename=filename,
            media_type="application/octet-stream",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'}
        )
    except Exception as e:
        raise HTTPException(500, str(e))

@app.post("/api/restore")
def restore_database(file: UploadFile = File(...)):
    try:
        temp = DB_PATH + ".tmp"
        with open(temp, "wb") as buf:
            shutil.copyfileobj(file.file, buf)
        shutil.move(temp, DB_PATH)
        return {"ok": True, "message": "Database restored. Restart the app to see changes."}
    except Exception as e:
        raise HTTPException(500, str(e))


def start_server():
    """Run the FastAPI server in a background thread."""
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="error")

# --- Catch-All Frontend Route (Must be at the very bottom!) ---
if os.path.isdir(static_dir):
    @app.get("/{full_path:path}", response_class=FileResponse, include_in_schema=False)
    def serve_frontend(full_path: str):
        file_path = os.path.join(static_dir, full_path)
        if os.path.isfile(file_path):
            return file_path
        return os.path.join(static_dir, "index.html")


def open_app_window():
    """Open the app as a native desktop window."""
    time.sleep(2)  # Wait for server to start

    # 1st choice: pywebview — true native window
    try:
        import webview
        window = webview.create_window(
            title="Pharmacy Manager",
            url="http://localhost:8000/",
            width=1366,
            height=768,
            min_size=(1024, 650),
            resizable=True,
        )
        webview.start()
        return  # Window opened and closed — exit cleanly
    except Exception:
        pass  # Fall through to Edge app mode

    # 2nd choice: Microsoft Edge in App mode — NO address bar / tabs, looks native
    # Edge is pre-installed on all Windows 10/11 machines
    import subprocess
    edge_candidates = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ]
    edge_exe = next((p for p in edge_candidates if os.path.exists(p)), None)
    if edge_exe:
        proc = subprocess.Popen([
            edge_exe,
            "--app=http://localhost:8000",
            "--window-size=1366,768",
            "--disable-extensions",
            "--no-first-run",
        ])
        proc.wait()  # Keep server alive until window is closed
        return

    # Last fallback: default browser
    import webbrowser
    webbrowser.open("http://localhost:8000")
    # Keep server alive
    while True:
        time.sleep(1)


if __name__ == "__main__":
    # Start FastAPI server in background thread
    server_thread = threading.Thread(target=start_server, daemon=True)
    server_thread.start()

    # Open the app window (blocking — app exits when window closes)
    open_app_window()
