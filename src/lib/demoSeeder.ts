import { supabase } from './supabase';
import type { TenantCategory } from './types';


export const PRESET_ITEMS: Record<
  Exclude<TenantCategory, 'school_college'>,
  Array<{
    name: string;
    category: string;
    price: number;
    unit: string;
    tax_percent: number;
  }>
> = {
  bakery_restaurant: [
    {
      name: 'Black Forest Pastry',
      category: 'Pastries',
      price: 65,
      unit: 'pcs',
      tax_percent: 5,
    },
    {
      name: 'Veg Puff',
      category: 'Snacks',
      price: 25,
      unit: 'pcs',
      tax_percent: 5,
    },
    {
      name: 'Paneer Burger',
      category: 'Fast Food',
      price: 110,
      unit: 'pcs',
      tax_percent: 5,
    },
    {
      name: 'Chocolate Truffle Cake (500g)',
      category: 'Cakes',
      price: 420,
      unit: 'pcs',
      tax_percent: 5,
    },
    {
      name: 'Cold Coffee',
      category: 'Beverages',
      price: 80,
      unit: 'glass',
      tax_percent: 5,
    },
  ],
  retail: [
    {
      name: 'Sona Masoori Rice (25kg)',
      category: 'Grains',
      price: 1350,
      unit: 'bag',
      tax_percent: 0,
    },
    {
      name: 'Sunflower Cooking Oil (1L)',
      category: 'Oils',
      price: 145,
      unit: 'pkt',
      tax_percent: 5,
    },
    {
      name: 'Toor Dal Premium (1kg)',
      category: 'Pulses',
      price: 168,
      unit: 'kg',
      tax_percent: 0,
    },
    {
      name: 'Biscuit Family Pack',
      category: 'Snacks',
      price: 40,
      unit: 'pkt',
      tax_percent: 12,
    },
    {
      name: 'Bath Soap (Pack of 4)',
      category: 'Personal Care',
      price: 140,
      unit: 'pack',
      tax_percent: 18,
    },
  ],
  market: [
    {
      name: 'Fresh Tomatoes',
      category: 'Vegetables',
      price: 32,
      unit: 'kg',
      tax_percent: 0,
    },
    {
      name: 'Onions Grade-A',
      category: 'Vegetables',
      price: 38,
      unit: 'kg',
      tax_percent: 0,
    },
    {
      name: 'Farm Chicken Curry Cut',
      category: 'Meat',
      price: 220,
      unit: 'kg',
      tax_percent: 0,
    },
    {
      name: 'Fresh Rohu Fish',
      category: 'Seafood',
      price: 190,
      unit: 'kg',
      tax_percent: 0,
    },
    {
      name: 'Coriander & Mint Bunch',
      category: 'Greens',
      price: 15,
      unit: 'bunch',
      tax_percent: 0,
    },
  ],
  clinic: [
    {
      name: 'General Doctor Consultation',
      category: 'OPD',
      price: 300,
      unit: 'visit',
      tax_percent: 0,
    },
    {
      name: 'Complete Blood Picture (CBP)',
      category: 'Lab Test',
      price: 350,
      unit: 'test',
      tax_percent: 0,
    },
    {
      name: 'Blood Sugar (Fasting + PP)',
      category: 'Lab Test',
      price: 180,
      unit: 'test',
      tax_percent: 0,
    },
    {
      name: 'ECG Screening',
      category: 'Diagnostics',
      price: 250,
      unit: 'test',
      tax_percent: 0,
    },
    {
      name: 'Dressing & First Aid',
      category: 'Procedure',
      price: 150,
      unit: 'session',
      tax_percent: 0,
    },
  ],
};

export async function createTenantWithSampleData(
  name: string,
  category: TenantCategory,
  phone: string,
  upiId = 'merchant@upi'
) {
  const { data: tenant, error } = await supabase
    .from('erp_tenants')
    .insert({
      name,
      category,
      phone,
      address: 'Main Road, Hanamkonda, Telangana',
      gstin_or_reg_no:
        category === 'school_college' ? 'REG-2026-TS09' : '36AABCU9603R1ZM',
      upi_id: upiId,
      receipt_footer:
        category === 'school_college'
          ? 'Fee once paid is non-refundable. Computer generated receipt.'
          : 'Thank you for visiting! Visit again.',
    })
    .select()
    .single();

  if (error || !tenant)
    throw error || new Error('Failed to create organization');

  if (category === 'school_college') {
    await supabase.from('erp_students').insert([
      {
        tenant_id: tenant.id,
        roll_no: '2026-101',
        full_name: 'Aarav Reddy',
        class_or_course: 'Class 10 - A',
        parent_phone: '9848011111',
        total_fee: 36000,
        paid_fee: 24000,
        is_sample: true,
      },
      {
        tenant_id: tenant.id,
        roll_no: '2026-102',
        full_name: 'Spandana Rao',
        class_or_course: 'Class 10 - A',
        parent_phone: '9848022222',
        total_fee: 36000,
        paid_fee: 36000,
        is_sample: true,
      },
      {
        tenant_id: tenant.id,
        roll_no: '2026-201',
        full_name: 'Karthik Varma',
        class_or_course: 'B.Sc MPC - 1st Year',
        parent_phone: '9848033333',
        total_fee: 48000,
        paid_fee: 16000,
        is_sample: true,
      },
    ]);
  } else {
    const sampleItems = PRESET_ITEMS[category].map((item) => ({
      ...item,
      tenant_id: tenant.id,
      stock_qty: 100,
      is_sample: true,
    }));
    await supabase.from('erp_items').insert(sampleItems);
  }

  return tenant;
}

export async function clearSampleDataForTenant(tenantId: string) {
  await supabase
    .from('erp_items')
    .delete()
    .eq('tenant_id', tenantId)
    .eq('is_sample', true);
  await supabase
    .from('erp_invoices')
    .delete()
    .eq('tenant_id', tenantId)
    .eq('is_sample', true);
  await supabase
    .from('erp_students')
    .delete()
    .eq('tenant_id', tenantId)
    .eq('is_sample', true);
  await supabase
    .from('erp_fee_receipts')
    .delete()
    .eq('tenant_id', tenantId)
    .eq('is_sample', true);
}
