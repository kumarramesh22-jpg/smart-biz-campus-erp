import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Printer,
  Share2,
  Search,
  ShoppingCart,
  Package,
  BarChart3,
  QrCode,
  CheckCircle2,
  Edit3,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { BillingItem, InvoiceLineItem, Tenant } from '../lib/types';


interface Props {
  tenant: Tenant;
}

export default function BillingModule({ tenant }: Props) {
  const [subTab, setSubTab] = useState<'pos' | 'items' | 'reports'>('pos');
  const [items, setItems] = useState<BillingItem[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  const [cart, setCart] = useState<InvoiceLineItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [extraInfo, setExtraInfo] = useState('');
  const [discount, setDiscount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'CASH' | 'CARD' | 'CREDIT'>('UPI');
  const [savingBill, setSavingBill] = useState(false);
  const [lastSavedInvoice, setLastSavedInvoice] = useState<any | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<BillingItem> | null>(null);

  const extraLabel =
    tenant.category === 'bakery_restaurant'
      ? 'Table No / Parcel'
      : tenant.category === 'clinic'
      ? 'Patient Age / Doctor'
      : 'Order Note / Vehicle';

  useEffect(() => {
    loadData();
  }, [tenant.id]);

  async function loadData() {
    const [itemsRes, invRes] = await Promise.all([
      supabase.from('erp_items').select('*').eq('tenant_id', tenant.id).order('name'),
      supabase
        .from('erp_invoices')
        .select('*')
        .eq('tenant_id', tenant.id)
        .order('created_at', { ascending: false })
        .limit(50),
    ]);
    if (itemsRes.data) setItems(itemsRes.data);
    if (invRes.data) setInvoices(invRes.data);
  }

  function addToCart(item: BillingItem) {
    setCart((prev) => {
      const existing = prev.find((c) => c.item_id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.item_id === item.id
            ? { ...c, qty: +(c.qty + 1).toFixed(2), line_total: +((c.qty + 1) * c.price).toFixed(2) }
            : c
        );
      }
      return [
        ...prev,
        {
          item_id: item.id,
          name: item.name,
          qty: 1,
          unit: item.unit,
          price: Number(item.price),
          tax_percent: Number(item.tax_percent),
          line_total: Number(item.price),
        },
      ];
    });
  }

  function updateQty(itemId: string, qty: number) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((c) => c.item_id !== itemId));
      return;
    }
    setCart((prev) =>
      prev.map((c) =>
        c.item_id === itemId ? { ...c, qty, line_total: +(qty * c.price).toFixed(2) } : c
      )
    );
  }

  const subtotal = +cart.reduce((sum, item) => sum + item.line_total, 0).toFixed(2);
  const taxTotal = +cart
    .reduce((sum, item) => sum + (item.line_total * item.tax_percent) / 100, 0)
    .toFixed(2);
  const grandTotal = Math.max(0, +(subtotal + taxTotal - discount).toFixed(2));

  async function handleGenerateBill() {
    if (cart.length === 0) return;
    setSavingBill(true);
    const invoiceNo = `INV-${Date.now().toString().slice(-6)}`;
    const payload = {
      tenant_id: tenant.id,
      invoice_no: invoiceNo,
      customer_name: customerName.trim() || 'Walk-in Customer',
      customer_phone: customerPhone.trim(),
      extra_info: extraInfo.trim(),
      subtotal,
      tax_total: taxTotal,
      discount,
      grand_total: grandTotal,
      payment_mode: paymentMode,
      payment_status: paymentMode === 'CREDIT' ? 'PENDING' : 'PAID',
      items_json: cart,
      is_sample: false,
    };

    const { data, error } = await supabase.from('erp_invoices').insert(payload).select().single();
    setSavingBill(false);
    if (!error && data) {
      setLastSavedInvoice(data);
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setExtraInfo('');
      setDiscount(0);
      loadData();
    }
  }

  function sendWhatsAppReceipt(inv: any) {
    const lines = (inv.items_json as InvoiceLineItem[])
      .map((i, idx) => `${idx + 1}. ${i.name} (${i.qty} ${i.unit}) = Rs.${i.line_total}`)
      .join('\n');
      function sendWhatsAppReceipt(inv: any) {
        const lines = (inv.items_json as InvoiceLineItem[])
          .map((i, idx) => `${idx + 1}. ${i.name} (${i.qty} ${i.unit}) = Rs.${i.line_total}`)
          .join('\n');
        const text = `*${tenant.name}*\nBill No: ${inv.invoice_no}\nCustomer: ${inv.customer_name}\n------------------\n${lines}\n------------------\nSubtotal: Rs.${inv.subtotal}\nTax: Rs.${inv.tax_total}\nDiscount: Rs.${inv.discount}\n*Grand Total: Rs.${inv.grand_total}* (${inv.payment_mode})\n\n${tenant.receipt_footer}`;
        const phone = inv.customer_phone ? `91${inv.customer_phone.replace(/\D/g, '').slice(-10)}` : '';
        window.open('https://wa.me' + phone + '?text=' + encodeURIComponent(text), '_blank');
      }
    
    e.preventDefault();
    if (!editingItem?.name) return;
    if (editingItem.id) {
      await supabase
        .from('erp_items')
        .update({
          name: editingItem.name,
          category: editingItem.category || 'General',
          price: Number(editingItem.price || 0),
          unit: editingItem.unit || 'pcs',
          tax_percent: Number(editingItem.tax_percent || 0),
          is_sample: false,
        })
        .eq('id', editingItem.id);
    } else {
      await supabase.from('erp_items').insert({
        tenant_id: tenant.id,
        name: editingItem.name,
        category: editingItem.category || 'General',
        price: Number(editingItem.price || 0),
        unit: editingItem.unit || 'pcs',
        tax_percent: Number(editingItem.tax_percent || 0),
        is_sample: false,
      });
    }
    setEditingItem(null);
    loadData();
  }

  async function deleteItem(id: string) {
    await supabase.from('erp_items').delete().eq('id', id);
    loadData();
  }

  const filteredItems = items.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.category.toLowerCase().includes(search.toLowerCase())
  );

  const todaySales = invoices.reduce((s, i) => s + Number(i.grand_total), 0);
  const pendingUdhaar = invoices
    .filter((i) => i.payment_status === 'PENDING')
    .reduce((s, i) => s + Number(i.grand_total), 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-xl shadow-sm border border-slate-200">
        <button
          onClick={() => setSubTab('pos')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm ${
            subTab === 'pos' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ShoppingCart className="w-4 h-4" /> Fast Billing (POS)
        </button>
        <button
          onClick={() => setSubTab('items')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm ${
            subTab === 'items' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Package className="w-4 h-4" /> Items & Services ({items.length})
        </button>
        <button
          onClick={() => setSubTab('reports')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm ${
            subTab === 'reports' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <BarChart3 className="w-4 h-4" /> Bills & Sales Report ({invoices.length})
        </button>
      </div>

      {subTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search item, test, vegetable, or service..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[520px] overflow-y-auto">
              {filteredItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className="text-left p-3 border border-slate-200 rounded-xl hover:border-blue-500 hover:bg-blue-50/50 transition flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">
                      {item.category}
                    </span>
                    <div className="font-semibold text-slate-800 text-sm line-clamp-2 mt-0.5">
                      {item.name}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-bold text-blue-600">Rs.{item.price}</span>
                    <span className="text-xs text-slate-500">per {item.unit}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <h3 className="font-bold text-slate-800 border-b pb-2">Current Bill</h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Customer / Patient Name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                />
                <input
                  type="tel"
                  placeholder="WhatsApp Phone"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                />
              </div>
              <input
                type="text"
                placeholder={extraLabel}
                value={extraInfo}
                onChange={(e) => setExtraInfo(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
              />

              <div className="max-h-56 overflow-y-auto divide-y border-t border-b">
                {cart.length === 0 ? (
                  <p className="text-sm text-slate-400 py-8 text-center">
                    Tap items on the left to add to bill
                  </p>
                ) : (
                  cart.map((c) => (
                    <div key={c.item_id} className="py-2 flex items-center justify-between gap-2 text-sm">
                      <div className="flex-1">
                        <div className="font-medium text-slate-800">{c.name}</div>
                        <div className="text-xs text-slate-500">
                          Rs.{c.price} x {c.qty} {c.unit}
                          {c.tax_percent > 0 ? ` (+${c.tax_percent}% GST)` : ''}
                        </div>
                      </div>
                      <input
                        type="number"
                        step="0.05"
                        value={c.qty}
                        onChange={(e) => updateQty(c.item_id, parseFloat(e.target.value) || 0)}
                        className="w-16 border border-slate-300 rounded px-2 py-1 text-center text-sm"
                      />
                      <div className="w-16 text-right font-semibold">Rs.{c.line_total}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>Rs.{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST / Tax</span>
                <span>Rs.{taxTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-slate-600">
                <span>Discount (Rs)</span>
                <input
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                  className="w-24 border border-slate-300 rounded px-2 py-1 text-right bg-white"
                />
              </div>
              <div className="flex justify-between text-lg font-bold text-slate-900 border-t pt-2">
                <span>Grand Total</span>
                <span className="text-blue-600">Rs.{grandTotal.toFixed(2)}</span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {(['UPI', 'CASH', 'CARD', 'CREDIT'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setPaymentMode(mode)}
                    className={`py-1.5 rounded-lg text-xs font-semibold border ${
                      paymentMode === mode
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <div className="flex gap-2 pt-2">
                {tenant.upi_id && grandTotal > 0 && (
                  <button
                    onClick={() => setShowQrModal(true)}
                    className="px-3 py-2.5 border border-blue-600 text-blue-600 rounded-xl font-semibold text-sm flex items-center gap-1.5 hover:bg-blue-50 bg-white"
                  >
                    <QrCode className="w-4 h-4" /> UPI QR
                  </button>
                )}
                <button
                  disabled={cart.length === 0 || savingBill}
                  onClick={handleGenerateBill}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold py-2.5 rounded-xl text-sm"
                >
                  {savingBill ? 'Saving...' : `Generate Bill (Rs.${grandTotal})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'items' && (
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-800">Catalog / Rate Card (Edit or Replace Sample Data)</h3>
            <button
              onClick={() =>
                setEditingItem({ name: '', category: 'General', price: 0, unit: 'pcs', tax_percent: 0 })
              }
              className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add New Item
            </button>
          </div>

          {editingItem && (
            <form onSubmit={saveItem} className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-slate-50 p-3 rounded-xl border">
              <input
                required
                placeholder="Item / Test Name"
                value={editingItem.name || ''}
                onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                className="sm:col-span-2 border rounded-lg px-3 py-1.5 text-sm bg-white"
              />
              <input
                placeholder="Category"
                value={editingItem.category || ''}
                onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                className="border rounded-lg px-3 py-1.5 text-sm bg-white"
              />
              <input
                required
                type="number"
                step="0.01"
                placeholder="Price (Rs)"
                value={editingItem.price ?? ''}
                onChange={(e) => setEditingItem({ ...editingItem, price: Number(e.target.value) })}
                className="border rounded-lg px-3 py-1.5 text-sm bg-white"
              />
              <input
                placeholder="Unit (pcs/kg/test)"
                value={editingItem.unit || ''}
                onChange={(e) => setEditingItem({ ...editingItem, unit: e.target.value })}
                className="border rounded-lg px-3 py-1.5 text-sm bg-white"
              />
              <div className="flex gap-1">
                <input
                  type="number"
                  placeholder="GST %"
                  value={editingItem.tax_percent ?? 0}
                  onChange={(e) => setEditingItem({ ...editingItem, tax_percent: Number(e.target.value) })}
                  className="w-20 border rounded-lg px-2 py-1.5 text-sm bg-white"
                />
                <button type="submit" className="flex-1 bg-emerald-600 text-white rounded-lg text-sm font-semibold">
                  Save
                </button>
              </div>
            </form>
          )}

          <div className="divide-y border rounded-xl overflow-hidden">
            {items.map((it) => (
              <div key={it.id} className="p-3 flex items-center justify-between hover:bg-slate-50 text-sm">
                <div>
                  <span className="font-semibold text-slate-800">{it.name}</span>
                  {it.is_sample && (
                    <span className="ml-2 text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                      Sample
                    </span>
                  )}
                  <div className="text-xs text-slate-500">
                    {it.category} • GST {it.tax_percent}%
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-bold text-slate-900">
                    Rs.{it.price} / {it.unit}
                  </span>
                  <button onClick={() => setEditingItem(it)} className="text-blue-600">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button onClick={() => deleteItem(it.id)} className="text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'reports' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <div className="text-xs text-slate-500 uppercase font-semibold">Total Billed Revenue</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">Rs.{todaySales.toFixed(2)}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <div className="text-xs text-slate-500 uppercase font-semibold">Total Invoices</div>
              <div className="text-2xl font-bold text-blue-600 mt-1">{invoices.length}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <div className="text-xs text-slate-500 uppercase font-semibold">Pending Credit / Udhaar</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">Rs.{pendingUdhaar.toFixed(2)}</div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 divide-y">
            {invoices.map((inv) => (
              <div key={inv.id} className="p-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div>
                  <div className="font-semibold text-slate-800">
                    {inv.invoice_no} • {inv.customer_name}
                  </div>
                  <div className="text-xs text-slate-500">
                    Mode: {inv.payment_mode} • Status: {inv.payment_status}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-900">Rs.{inv.grand_total}</span>
                  <button
                    onClick={() => setLastSavedInvoice(inv)}
                    className="border px-2.5 py-1 rounded-lg inline-flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print
                  </button>
                  <button
                    onClick={() => sendWhatsAppReceipt(inv)}
                    className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 font-medium"
                  >
                    <Share2 className="w-3.5 h-3.5" /> WhatsApp
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {lastSavedInvoice && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-emerald-600 font-bold">
                <CheckCircle2 className="w-5 h-5" /> Receipt Ready
              </div>
              <button onClick={() => setLastSavedInvoice(null)} className="text-slate-400 text-sm">
                Close
              </button>
            </div>
            <div id="printable-receipt" className="text-xs font-mono space-y-2 border p-3 rounded-lg bg-slate-50">
              <div className="text-center font-bold text-sm">{tenant.name}</div>
              <div className="text-center text-slate-500">{tenant.address}</div>
              <div className="border-t border-dashed pt-2 flex justify-between">
                <span>Bill: {lastSavedInvoice.invoice_no}</span>
                <span>{lastSavedInvoice.payment_mode}</span>
              </div>
              <div>Cust: {lastSavedInvoice.customer_name}</div>
              <div className="border-t border-dashed pt-2 space-y-1">
                {(lastSavedInvoice.items_json as InvoiceLineItem[]).map((item, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>
                      {item.name} ({item.qty} {item.unit})
                    </span>
                    <span>Rs.{item.line_total}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-dashed pt-2 font-bold text-sm flex justify-between">
                <span>TOTAL</span>
                <span>Rs.{lastSavedInvoice.grand_total}</span>
              </div>
              <div className="text-center text-[11px] text-slate-500 pt-2">{tenant.receipt_footer}</div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 bg-slate-900 text-white py-2 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print
              </button>
              <button
                onClick={() => sendWhatsAppReceipt(lastSavedInvoice)}
                className="flex-1 bg-emerald-600 text-white py-2 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-4 h-4" /> WhatsApp
              </button>
              </div>
        </div>
      </div>
    )}


      {showQrModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-xs w-full p-5 text-center space-y-3">
            <h4 className="font-bold text-slate-800">Scan to Pay Rs.{grandTotal}</h4>
            <img
                      src={
                        'https://qrserver.com' +
                        encodeURIComponent(
                          `upi://pay?pa=${tenant.upi_id}&pn=${tenant.name}&am=${grandTotal}&cu=INR`
                        )
                      }
            
            
   
            />
            <p className="text-xs text-slate-500">UPI ID: {tenant.upi_id}</p>
            <button
              onClick={() => setShowQrModal(false)}
              className="w-full bg-slate-900 text-white py-2 rounded-xl text-sm font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
