export type PaymentMethod = 'Cartão de Crédito' | 'Cartão de Débito' | 'Pix' | 'Dinheiro' | 'A Acertar';

export interface SaleItem {
  id: string;
  productName: string;
  quantity: number;
  unit: 'kg' | 'un';
  unitPrice: number;
  total: number;
}

export interface Sale {
  id: string;
  clientName: string;
  items: SaleItem[];
  total: number;
  paymentMethod?: PaymentMethod;
  status: 'open' | 'closed';
  createdAt: string; // ISO string
  closedAt?: string; // ISO string
}

export interface RegisteredProduct {
  id: string;
  name: string;
  price: number;
  unit: 'kg' | 'un';
}

export interface RegisteredCustomer {
  id: string;
  name: string;
  associatedNames: string[]; // Aliases
  buildingName: string;
  buildingNumber: string;
  phone: string;
}

export interface AppData {
  sales: Sale[];
  registeredProducts?: RegisteredProduct[];
  registeredCustomers?: RegisteredCustomer[];
  pixKey?: string;
}
