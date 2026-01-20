export interface Product {
  id: number;
  name: string;
  barcode: string;
  price: number;
  stock: number;
  category: string;
  is_weighted?: boolean;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Sale {
  id?: number;
  items: CartItem[];
  total: number;
  paymentMethod: 'cash' | 'card';
  date?: string;
  customerId?: number;
  type?: 'cash' | 'credit';
  status?: 'paid' | 'pending';
}
