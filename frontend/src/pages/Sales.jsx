import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, ShoppingCart, Trash2, Plus, Minus, CreditCard, Banknote, FileText, PackageSearch, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const API_URL = 'http://localhost:8000/api';

export default function Sales() {
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [medicines, setMedicines] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [discount, setDiscount] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [invoice, setInvoice] = useState(null);

  useEffect(() => { fetchMedicines(); }, []);

  const fetchMedicines = async () => {
    try {
      const response = await axios.get(`${API_URL}/medicines`);
      setMedicines(response.data);
    } catch (error) { console.error('Error fetching medicines:', error); }
  };

  const addToCart = (medicine) => {
    if (medicine.stock_quantity <= 0) { alert('Out of stock!'); return; }
    setCart(prevCart => {
      const existing = prevCart.find(item => item.id === medicine.id);
      if (existing) {
        if (existing.quantity >= medicine.stock_quantity) { alert('Cannot exceed available stock!'); return prevCart; }
        return prevCart.map(item => item.id === medicine.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prevCart, { ...medicine, quantity: 1 }];
    });
  };

  const removeFromCart = (id) => setCart(cart.filter(item => item.id !== id));

  const updateQuantity = (id, delta) => {
    setCart(prevCart => prevCart.map(item => {
      if (item.id === id) {
        const newQuantity = item.quantity + delta;
        if (newQuantity > 0 && newQuantity <= item.stock_quantity) return { ...item, quantity: newQuantity };
      }
      return item;
    }));
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.selling_price * item.quantity), 0);
  const taxRate = 0.05;
  const taxAmount = (subtotal - discount) * taxRate;
  const grandTotal = subtotal - discount + taxAmount;

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsProcessing(true);
    try {
      const saleData = {
        user_id: 1,
        payment_method: paymentMethod,
        discount: discount,
        items: cart.map(item => ({ medicine_id: item.id, quantity: item.quantity, unit_price: item.selling_price }))
      };
      const response = await axios.post(`${API_URL}/sales`, saleData);
      setInvoice({ ...response.data, items: cart, subtotal, taxAmount, grandTotal, discount, paymentMethod });
      setCart([]);
      setDiscount(0);
      fetchMedicines();
    } catch (error) { console.error('Checkout failed:', error); alert('Checkout failed!'); }
    finally { setIsProcessing(false); }
  };

  const startNewSale = () => setInvoice(null);

  const filteredMedicines = medicines.filter(med =>
    med.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (med.medicine_type && med.medicine_type.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="flex h-screen bg-[var(--color-bg)] text-[var(--color-text)] overflow-hidden">
      
      {/* Invoice Modal Overlay */}
      {invoice && (
        <div className="fixed inset-0 bg-[var(--color-navy)]/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-[0_1px_3px_0_rgba(0,0,0,0.04)] max-w-md w-full p-8 flex flex-col items-center"
          >
            <div className="w-16 h-16 bg-[#DCFCE7] text-[var(--color-success)] rounded-full flex items-center justify-center mb-6">
              <CheckCircle size={32} />
            </div>
            <h2 className="text-2xl font-bold text-[var(--color-navy)] mb-2">Payment Successful</h2>
            <p className="text-[var(--color-text-muted)] mb-8">Receipt #{invoice.id || Math.floor(Math.random() * 100000)}</p>
            
            <div className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 mb-8 text-sm">
              <div className="border-b border-[var(--color-border)] pb-3 mb-3 space-y-2">
                {invoice.items && invoice.items.map(item => (
                  <div key={item.id} className="flex justify-between text-[var(--color-text)]">
                    <span>{item.name} x {item.quantity}</span>
                    <span>Rs. {(item.selling_price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1 text-[var(--color-text-muted)]">
                <div className="flex justify-between"><span>Subtotal</span><span>Rs. {invoice.subtotal.toFixed(2)}</span></div>
                {invoice.discount > 0 && <div className="flex justify-between text-[var(--color-success)]"><span>Discount</span><span>-Rs. {invoice.discount.toFixed(2)}</span></div>}
                <div className="flex justify-between"><span>Tax (5%)</span><span>Rs. {invoice.taxAmount.toFixed(2)}</span></div>
              </div>
              <div className="flex justify-between items-center mt-4 pt-3 border-t border-[var(--color-border)] font-bold text-lg text-[var(--color-navy)]">
                <span>Total</span>
                <span>Rs. {invoice.grandTotal.toFixed(2)}</span>
              </div>
              <div className="mt-4 flex items-center justify-center gap-2 text-[var(--color-text-muted)]">
                {invoice.paymentMethod === 'Cash' && <Banknote size={16} />}
                {invoice.paymentMethod === 'Card' && <CreditCard size={16} />}
                {invoice.paymentMethod === 'Credit' && <FileText size={16} />}
                <span>Paid via {invoice.paymentMethod}</span>
              </div>
            </div>
            
            <button onClick={startNewSale} className="btn-primary w-full py-3 rounded-xl font-semibold">
              Start New Sale
            </button>
          </motion.div>
        </div>
      )}

      {/* Main POS Interface */}
      <div className="flex-1 flex flex-col p-6 gap-6 overflow-hidden">
        {/* Header & Search */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">Point of Sale</h1>
            <p className="page-subtitle">Manage retail transactions quickly</p>
          </div>
          <div className="relative w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" size={20} />
            <input 
              type="text" 
              placeholder="Search medicines..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field w-full pl-10 bg-white"
            />
          </div>
        </div>

        {/* Medicine Grid */}
        <div className="flex-1 overflow-y-auto pr-2">
          {filteredMedicines.length === 0 ? (
            <div className="empty-state h-full flex flex-col items-center justify-center">
              <PackageSearch size={48} className="mb-4 text-[var(--color-text-muted)] opacity-50" />
              <p className="text-[var(--color-text-muted)] text-lg">No medicines found</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredMedicines.map(med => (
                <motion.div
                  key={med.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => addToCart(med)}
                  className="card-p card-hover cursor-pointer border-2 border-transparent hover:border-[var(--color-primary)] bg-white rounded-2xl flex flex-col justify-between h-36"
                >
                  <div>
                    <h3 className="font-semibold text-[var(--color-navy)] truncate" title={med.name}>{med.name}</h3>
                    <p className="text-xs text-[var(--color-text-muted)]">{med.medicine_type || 'Generic'}</p>
                  </div>
                  <div className="flex items-center justify-between mt-auto pt-4">
                    <span className="font-bold text-[var(--color-primary)]">Rs. {med.selling_price}</span>
                    <span className={`badge ${med.stock_quantity > 10 ? 'badge-success' : med.stock_quantity > 0 ? 'badge-warning' : 'badge-danger'}`}>
                      {med.stock_quantity}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Cart Right Panel */}
      <div className="w-[400px] bg-white border-l border-[var(--color-border)] shadow-[0_1px_3px_0_rgba(0,0,0,0.04)] flex flex-col">
        <div className="p-6 border-b border-[var(--color-border)] flex items-center justify-between">
          <h2 className="text-xl font-bold text-[var(--color-navy)] flex items-center gap-2">
            <ShoppingCart size={24} className="text-[var(--color-primary)]" />
            Current Order
          </h2>
          <span className="badge badge-neutral">{cart.length} Items</span>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="empty-state h-full flex flex-col items-center justify-center">
              <ShoppingCart size={64} className="mb-4 text-[var(--color-text-muted)] opacity-30" />
              <p className="text-[var(--color-text-muted)] font-medium text-lg">Your cart is empty</p>
              <p className="text-sm text-[var(--color-text-subtle)] mt-1">Add items from the grid to start</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.id} className="card-p bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl flex items-center justify-between p-3">
                <div className="flex-1 min-w-0 pr-3">
                  <h4 className="font-semibold text-sm text-[var(--color-navy)] truncate">{item.name}</h4>
                  <p className="text-xs text-[var(--color-text-muted)]">Rs. {item.selling_price}</p>
                </div>
                <div className="flex items-center gap-1 bg-white rounded-lg border border-[var(--color-border)] p-1">
                  <button onClick={() => updateQuantity(item.id, -1)} className="btn-ghost p-1 text-[var(--color-text-muted)] hover:text-[var(--color-navy)]">
                    <Minus size={14} />
                  </button>
                  <span className="text-sm font-semibold w-6 text-center">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.id, 1)} className="btn-ghost p-1 text-[var(--color-text-muted)] hover:text-[var(--color-navy)]">
                    <Plus size={14} />
                  </button>
                </div>
                <div className="ml-3 font-semibold text-sm w-16 text-right">
                  Rs. {item.selling_price * item.quantity}
                </div>
                <button onClick={() => removeFromCart(item.id)} className="ml-2 btn-ghost text-danger p-1 hover:bg-red-50 rounded-md">
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Checkout Summary */}
        <div className="p-6 bg-[var(--color-surface)] border-t border-[var(--color-border)]">
          <div className="space-y-3 mb-6">
            <div className="flex justify-between text-sm text-[var(--color-text-muted)]">
              <span>Subtotal</span>
              <span className="font-medium text-[var(--color-navy)]">Rs. {subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-[var(--color-text-muted)]">Discount (Rs.)</span>
              <input 
                type="number" 
                min="0"
                value={discount} 
                onChange={(e) => setDiscount(Number(e.target.value) || 0)} 
                className="input-field w-24 text-right py-1 h-8 text-sm"
              />
            </div>
            <div className="flex justify-between text-sm text-[var(--color-text-muted)]">
              <span>Tax (5%)</span>
              <span className="font-medium text-[var(--color-navy)]">Rs. {taxAmount.toFixed(2)}</span>
            </div>
            <div className="pt-3 border-t border-[var(--color-border)] flex justify-between items-center">
              <span className="text-lg font-semibold text-[var(--color-navy)]">Grand Total</span>
              <span className="text-xl font-bold text-[var(--color-primary)]">Rs. {grandTotal.toFixed(2)}</span>
            </div>
          </div>

          <div className="mb-4">
            <label className="label-text mb-2 block">Payment Method</label>
            <div className="flex gap-2">
              {['Cash', 'Card', 'Credit'].map(method => (
                <button
                  key={method}
                  onClick={() => setPaymentMethod(method)}
                  className={`flex-1 flex flex-col items-center justify-center py-2 px-1 rounded-xl text-xs font-medium border-2 transition-all ${
                    paymentMethod === method 
                      ? 'border-[var(--color-primary)] bg-blue-50 text-[var(--color-primary)]' 
                      : 'border-[var(--color-border)] bg-white text-[var(--color-text-muted)] hover:bg-slate-50'
                  }`}
                >
                  {method === 'Cash' && <Banknote size={18} className="mb-1" />}
                  {method === 'Card' && <CreditCard size={18} className="mb-1" />}
                  {method === 'Credit' && <FileText size={18} className="mb-1" />}
                  {method}
                </button>
              ))}
            </div>
          </div>

          <button 
            onClick={handleCheckout} 
            disabled={isProcessing || cart.length === 0} 
            className="btn-secondary w-full py-4 rounded-xl text-lg font-bold flex justify-between items-center px-6 shadow-sm"
          >
            <span>{isProcessing ? 'Processing...' : 'Checkout'}</span>
            {!isProcessing && <span>Rs. {grandTotal.toFixed(2)}</span>}
          </button>
        </div>
      </div>
    </div>
  );
}
