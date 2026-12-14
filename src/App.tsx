import React, { useEffect, useState } from 'react';
import {
  Store,
  GraduationCap,
  PlusCircle,
  Settings,
  Trash2,
  Building2,
  Sparkles,
  Check,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import type { Tenant, TenantCategory } from './lib/types';

import {
  clearSampleDataForTenant,
  createTenantWithSampleData,
} from './lib/demoSeeder';
import BillingModule from './modules/BillingModule';
import EducationModule from './modules/EducationModule';

const CATEGORY_LABELS: Record<TenantCategory, string> = {
  bakery_restaurant: 'Bakery / Restaurant / Cafe',
  retail: 'Kirana / Retail / Supermarket',
  market: 'Vegetable / Meat / Fish Market',
  clinic: 'Clinic / Diagnostic Center',
  school_college: 'School / Degree / Junior College',
};

export default function App() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [activeTenant, setActiveTenant] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] =
    useState<TenantCategory>('bakery_restaurant');
  const [newPhone, setNewPhone] = useState('');
  const [newUpi, setNewUpi] = useState('merchant@upi');
  const [creating, setCreating] = useState(false);

  const [editProfile, setEditProfile] = useState<Tenant | null>(null);
  const [statusToast, setStatusToast] = useState('');

  useEffect(() => {
    fetchTenants();
  }, []);

  async function fetchTenants() {
    setLoading(true);
    const { data } = await supabase
      .from('erp_tenants')
      .select('*')
      .order('created_at', { ascending: false });
    if (data && data.length > 0) {
      setTenants(data);
      setActiveTenant((prev) => data.find((t) => t.id === prev?.id) || data[0]);
    } else {
      setTenants([]);
      setActiveTenant(null);
    }
    setLoading(false);
  }

  function showMsg(msg: string) {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(''), 3500);
  }

  async function handleCreateTenant(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    setCreating(true);
    try {
      const created = await createTenantWithSampleData(
        newName.trim(),
        newCategory,
        newPhone.trim(),
        newUpi.trim() || 'merchant@upi'
      );
      setNewName('');
      setNewPhone('');
      setShowNewModal(false);
      await fetchTenants();
      setActiveTenant(created);
      showMsg(`Created "${created.name}" with live sample data!`);
    } catch (err: any) {
      alert(err?.message || 'Error creating workspace');
    }
    setCreating(false);
  }

  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!editProfile) return;
    await supabase
      .from('erp_tenants')
      .update({
        name: editProfile.name,
        phone: editProfile.phone,
        address: editProfile.address,
        gstin_or_reg_no: editProfile.gstin_or_reg_no,
        upi_id: editProfile.upi_id,
        receipt_footer: editProfile.receipt_footer,
      })
      .eq('id', editProfile.id);
    setShowSettingsModal(false);
    await fetchTenants();
    showMsg('Organization profile updated!');
  }

  async function handleClearSampleData() {
    if (!activeTenant) return;
    if (
      !window.confirm(
        'Delete all pre-loaded sample items/students so you can enter real data?'
      )
    )
      return;
    await clearSampleDataForTenant(activeTenant.id);
    setShowSettingsModal(false);
    await fetchTenants();
    showMsg('Sample data cleared! Ready for real customer data.');
  }
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* TOP BAR: BRAND, WORKSPACE SWITCHER & QUICK DEMO CREATOR */}
      <header className="bg-slate-900 text-white sticky top-0 z-40 shadow">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="bg-blue-600 p-2 rounded-xl">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-base leading-tight">
                SmartBiz & Campus ERP
              </div>
              <div className="text-[11px] text-slate-400">
                Universal Billing + School & College Suite
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {tenants.length > 0 && (
              <select
                value={activeTenant?.id || ''}
                onChange={(e) => {
                  const found = tenants.find((t) => t.id === e.target.value);
                  if (found) setActiveTenant(found);
                }}
                className="bg-slate-800 border border-slate-700 text-white text-sm rounded-xl px-3 py-2 font-medium"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (
                    {t.category === 'school_college' ? 'Campus' : 'Billing'})
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => setShowNewModal(true)}
              className="bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" /> + New Demo / Client
            </button>

            {activeTenant && (
              <button
                onClick={() => {
                  setEditProfile({ ...activeTenant });
                  setShowSettingsModal(true);
                }}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5"
              >
                <Settings className="w-4 h-4" /> Edit Profile / Reset
              </button>
            )}
          </div>
        </div>
      </header>

      {statusToast && (
        <div className="max-w-7xl mx-auto px-4 pt-3">
          <div className="bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 shadow">
            <Check className="w-4 h-4" /> {statusToast}
          </div>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="max-w-7xl mx-auto px-4 py-5">
        {loading ? (
          <div className="text-center py-20 text-slate-500 font-medium">
            Loading live database...
          </div>
        ) : !activeTenant ? (
          <div className="max-w-xl mx-auto bg-white rounded-2xl p-8 text-center shadow-sm border border-slate-200 space-y-4 mt-8">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Launch Your First Live Business or Campus
            </h2>
            <p className="text-sm text-slate-500">
              Create a working Bakery, Kirana, Market, Clinic, or School/College
              workspace pre-loaded with sample data. Clients can edit or wipe
              sample data anytime.
            </p>
            <button
              onClick={() => setShowNewModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" /> Create First Workspace
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-xl text-white ${
                    activeTenant.category === 'school_college'
                      ? 'bg-indigo-600'
                      : 'bg-blue-600'
                  }`}
                >
                  {activeTenant.category === 'school_college' ? (
                    <GraduationCap className="w-6 h-6" />
                  ) : (
                    <Store className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h1 className="font-bold text-lg text-slate-900">
                    {activeTenant.name}
                  </h1>
                  <div className="text-xs text-slate-500">
                    {CATEGORY_LABELS[activeTenant.category]} •{' '}
                    {activeTenant.phone} • UPI: {activeTenant.upi_id}
                  </div>
                </div>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                {activeTenant.category === 'school_college'
                  ? 'Campus Administration Mode'
                  : 'POS Billing Mode'}
              </span>
            </div>

            {activeTenant.category === 'school_college' ? (
              <EducationModule tenant={activeTenant} />
            ) : (
              <BillingModule tenant={activeTenant} />
            )}
          </div>
        )}
      </main>

      {/* MODAL: CREATE NEW BUSINESS OR SCHOOL/COLLEGE */}
      {showNewModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreateTenant}
            className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">
              Create New Business or Campus
            </h3>
            <div className="space-y-3 text-sm">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Business / Institution Type
                </label>
                <select
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value as TenantCategory)
                  }
                  className="w-full border rounded-xl px-3 py-2 bg-white"
                >
                  {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Shop / Clinic / College Name
                </label>
                <input
                  required
                  placeholder="e.g. Sri Sai Bakery or Kakatiya Junior College"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full border rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    required
                    placeholder="98480XXXXX"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full border rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    UPI ID (for QR)
                  </label>
                  <input
                    placeholder="shop@upi"
                    value={newUpi}
                    onChange={(e) => setNewUpi(e.target.value)}
                    className="w-full border rounded-xl px-3 py-2"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="flex-1 border py-2.5 rounded-xl text-sm font-medium"
              >
                Cancel
              </button>
              <button
                disabled={creating}
                type="submit"
                className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold"
              >
                {creating ? 'Setting up...' : 'Create with Sample Data'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: EDIT CLIENT PROFILE & CLEAR SAMPLE DATA */}
      {showSettingsModal && editProfile && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleUpdateProfile}
            className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">
              Customize Client Details
            </h3>
            <input
              required
              placeholder="Business / College Name"
              value={editProfile.name}
              onChange={(e) =>
                setEditProfile({ ...editProfile, name: e.target.value })
              }
              className="w-full border rounded-xl px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Phone"
                value={editProfile.phone}
                onChange={(e) =>
                  setEditProfile({ ...editProfile, phone: e.target.value })
                }
                className="border rounded-xl px-3 py-2 text-sm"
              />
              <input
                placeholder="UPI ID"
                value={editProfile.upi_id}
                onChange={(e) =>
                  setEditProfile({ ...editProfile, upi_id: e.target.value })
                }
                className="border rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <input
              placeholder="GSTIN or College Reg No"
              value={editProfile.gstin_or_reg_no}
              onChange={(e) =>
                setEditProfile({
                  ...editProfile,
                  gstin_or_reg_no: e.target.value,
                })
              }
              className="w-full border rounded-xl px-3 py-2 text-sm"
            />
            <input
              placeholder="Full Address"
              value={editProfile.address}
              onChange={(e) =>
                setEditProfile({ ...editProfile, address: e.target.value })
              }
              className="w-full border rounded-xl px-3 py-2 text-sm"
            />
            <input
              placeholder="Receipt Footer Message"
              value={editProfile.receipt_footer}
              onChange={(e) =>
                setEditProfile({
                  ...editProfile,
                  receipt_footer: e.target.value,
                })
              }
              className="w-full border rounded-xl px-3 py-2 text-sm"
            />

            <div className="pt-2 border-t">
              <button
                type="button"
                onClick={handleClearSampleData}
                className="w-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear Sample Data (Replace
                with Real Customer Data)
              </button>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="flex-1 border py-2 rounded-xl text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-slate-900 text-white py-2 rounded-xl text-sm font-semibold"
              >
                Save Profile
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
