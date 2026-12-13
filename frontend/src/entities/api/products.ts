import api from './transport';

//API Product
export const productsApi = {
  getProducts: async (params: {
    page?: number;
    size?: number;
    category?: string;
    status?: string;
    query?: string;
  }) => {
    const response = await api.get('/api/v1/products', { params });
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

  getCategorySchema: async (category: string) => {
    const response = await api.get(
      `/api/v1/products/categories/${encodeURIComponent(category)}/attributes-schema`
    );
    return response.data;
  },
};
