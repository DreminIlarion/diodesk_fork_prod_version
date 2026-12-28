import type { Product } from '@/entities/product/ProductCard';
import api from './transport';

//API Product
export const productsApi = {
  getOwners: async (id:string,page:number,size:number,signal:AbortSignal) =>
    (await api.get<{items:{id:string;counterparty_id:string;name:string;serial_number:string|null}[];total_pages:number}>(
      '/api/v1/products/'+id+'/counterparties',{params:{page,size},signal})).data,

  getProducts: async (params: {
    page?: number;
    size?: number;
    category?: string;
    status?: string;
    query?: string;
  }, signal?: AbortSignal) => {
    const response = await api.get('/api/v1/products', { params, signal });
    return response.data;
  },

  createProduct: async (payload: {
    name: string;
    vendor: string;
    category: string;
    description?: string;
    version?: string;
    status: string;
    attributes: Record<string, any>;
  }) => {
    const response = await api.post('/api/v1/products', payload);
    return response.data;
  },

  getProduct: async (id:string,signal?:AbortSignal) =>
    (await api.get<Product>('/api/v1/products/'+id,{signal})).data,

  updateProduct: async (id:string,payload:Partial<Omit<Product,'id'|'display_name'>>) =>
    (await api.patch<Product>('/api/v1/products/'+id,payload)).data,

  updateRegistrationNumber: async (id: string, registrationNumber: string) => {
    const response = await api.patch<Product>(`/api/v1/products/${id}`, {
      registration_number: registrationNumber,
    });
    return response.data;
  },

  getCategorySchema: async (category: string) => {
    const response = await api.get(
      `/api/v1/products/categories/${encodeURIComponent(category)}/attributes-schema`
    );
    return response.data;
  },
};
