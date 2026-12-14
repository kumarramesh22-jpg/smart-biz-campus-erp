export type TenantCategory =
  | 'retail'
  | 'bakery_restaurant'
  | 'market'
  | 'clinic'
  | 'school_college';

export interface Tenant {
  id: string;
  name: string;
  category: TenantCategory;
  phone: string;
  address: string;
  gstin_or_reg_no: string;
  upi_id: string;
  receipt_footer: string;
}

export interface BillingItem {
  id: string;
  tenant_id: string;
  name: string;
  category: string;
  price: number;
  unit: string;
  tax_percent: number;
  stock_qty: number;
  is_sample: boolean;
}

export interface InvoiceLineItem {
  item_id: string;
  name: string;
  qty: number;
  unit: string;
  price: number;
  tax_percent: number;
  line_total: number;
}

export interface Student {
  id: string;
  tenant_id: string;
  roll_no: string;
  full_name: string;
  class_or_course: string;
  parent_phone: string;
  total_fee: number;
  paid_fee: number;
  status: string;
  is_sample: boolean;
}
