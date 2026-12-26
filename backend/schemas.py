from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class MedicineBase(BaseModel):
    name: str
    brand_name: Optional[str] = None
    medicine_type: Optional[str] = None
    purchase_price: float
    selling_price: float
    stock_quantity: Optional[int] = 0
    min_stock: Optional[int] = 10
    supplier_id: Optional[int] = None

class MedicineCreate(MedicineBase):
    pass

class MedicineResponse(MedicineBase):
    id: int
    class Config:
        from_attributes = True

# --- Sale ---
class SaleItemCreate(BaseModel):
    medicine_id: int
    quantity: int
    unit_price: float

class SaleItemResponse(BaseModel):
    id: int
    sale_id: int
    medicine_id: int
    quantity: int
    unit_price: float
    total_price: float
    class Config:
        from_attributes = True

class SaleItemDetailResponse(BaseModel):
    id: int
    medicine_id: int
    quantity: int
    unit_price: float
    total_price: float
    medicine: MedicineResponse
    class Config:
        from_attributes = True

class SaleCreate(BaseModel):
    customer_id: Optional[int] = None
    payment_method: str = "Cash"
    discount: float = 0.0
    items: List[SaleItemCreate]

class SaleResponse(BaseModel):
    id: int
    customer_id: Optional[int]
    total_amount: float
    discount: float
    tax: float
    grand_total: float
    payment_method: str
    created_at: datetime
    items: List[SaleItemResponse]
    class Config:
        from_attributes = True

class SaleDetailedResponse(BaseModel):
    id: int
    customer_id: Optional[int]
    total_amount: float
    discount: float
    tax: float
    grand_total: float
    payment_method: str
    notes: Optional[str]
    created_at: datetime
    items: List[SaleItemDetailResponse]
    class Config:
        from_attributes = True

# --- Customer ---
class CustomerBase(BaseModel):
    name: str
    phone: Optional[str] = None
    address: Optional[str] = None
    animal_name: Optional[str] = None
    animal_type: Optional[str] = None
    credit_balance: float = 0.0

class CustomerCreate(CustomerBase):
    pass

class CustomerResponse(CustomerBase):
    id: int
    class Config:
        from_attributes = True

# --- Supplier ---
class SupplierBase(BaseModel):
    name: str
    company: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    gst_number: Optional[str] = None

class SupplierCreate(SupplierBase):
    pass

class SupplierResponse(SupplierBase):
    id: int
    class Config:
        from_attributes = True

# --- Purchase ---
class PurchaseItemCreate(BaseModel):
    medicine_id: int
    quantity: int
    unit_cost: float

class PurchaseItemResponse(BaseModel):
    id: int
    medicine_id: int
    quantity: int
    unit_cost: float
    total_cost: float
    medicine: MedicineResponse
    class Config:
        from_attributes = True

class PurchaseCreate(BaseModel):
    supplier_id: Optional[int] = None
    amount_paid: float = 0.0
    payment_method: str = "Cash"
    status: str = "Received"
    notes: Optional[str] = None
    items: List[PurchaseItemCreate]

class PurchaseResponse(BaseModel):
    id: int
    supplier_id: Optional[int]
    total_amount: float
    amount_paid: float
    payment_method: str
    status: str
    notes: Optional[str]
    created_at: datetime
    supplier: Optional[SupplierResponse]
    items: List[PurchaseItemResponse]
    class Config:
        from_attributes = True

# --- Payments ---
class PaymentResponse(BaseModel):
    id: int
    payment_type: str
    amount: float
    payment_method: str
    reference_id: Optional[int]
    notes: Optional[str]
    created_at: datetime
    class Config:
        from_attributes = True

# --- Settings ---
class SettingBase(BaseModel):
    key: str
    value: str

class SettingResponse(SettingBase):
    id: int
    class Config:
        from_attributes = True

# --- Dashboard ---
class ChartDataPoint(BaseModel):
    label: str
    sales: float
    profit: float

class DashboardStats(BaseModel):
    today_sales: float
    today_profit: float
    medicines_in_stock: int
    low_stock_alerts: int
    total_customers: int
    pending_dues: float
    chart_data: List[ChartDataPoint]
    category_data: dict
