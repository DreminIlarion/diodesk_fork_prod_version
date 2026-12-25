import { collectPages } from '@/shared/lib/pagination';
import { usersApi } from './users';
import api from './transport';
import type {
  Counterparty,
  CreateCounterpartyInput,
  CreateBranchInput,
  ContactPerson,
  CreateContactPersonInput,
  UpdateContactPersonInput,
  CounterpartyCustomer,
  PaginatedResponse,
} from '@/entities/types';

// ==== Counterparties API ====
export const counterpartiesApi = {
  // Получить список контрагентов (с пагинацией)
  getAll: async (
    page: number = 1,
    size: number = 10,
    params?: {
      parent_id?: string;
    },
    signal?: AbortSignal
  ): Promise<PaginatedResponse<Counterparty>> => {
    const response = await api.get<PaginatedResponse<Counterparty>>('/api/v1/counterparties', {
      signal,
      params: {
        page,
        size,
        parent_id: params?.parent_id,
      },
    });
    return response.data;
  },

  // Получить контрагента по ID
  getById: async (id: string): Promise<Counterparty> => {
    const response = await api.get<Counterparty>(`/api/v1/counterparties/${id}`);
    return response.data;
  },

  // Создать контрагента
  create: async (data: CreateCounterpartyInput): Promise<Counterparty> => {
    const response = await api.post<Counterparty>('/api/v1/counterparties', data);
    return response.data;
  },

  // Обновить контрагента
  update: async (id: string, data: Partial<CreateCounterpartyInput>): Promise<Counterparty> => {
    const response = await api.patch<Counterparty>(`/api/v1/counterparties/${id}`, data);
    return response.data;
  },

  // Удалить контрагента
  delete: async (id: string): Promise<void> => {
    await api.delete(`/api/v1/counterparties/${id}`);
  },

  // Добавить обособленное подразделение
  createBranch: async (counterpartyId: string, data: CreateBranchInput): Promise<Counterparty> => {
    const response = await api.post<Counterparty>(`/api/v1/counterparties/${counterpartyId}`, data);
    return response.data;
  },

  // Получить контактное лицо
  getContactPerson: async (id: string): Promise<ContactPerson> => {
    const response = await api.get<ContactPerson>(`/api/v1/counterparties/${id}/contact-person`);
    return response.data;
  },

 

  // Получить клиентов контрагента
  getCustomers: async (id: string): Promise<CounterpartyCustomer[]> => {
    return (await collectPages((page, size) => usersApi.getCustomers(id, page, size))).items;
  },

  

  // Получить подразделения — теперь грузим все страницы
  getBranches: async (id: string): Promise<Counterparty[]> => {
    let page = 1;
    let totalPages = 1;
    const items: Counterparty[] = [];

    do {
      const response = await counterpartiesApi.getAll(page, 100, { parent_id: id });
      items.push(...response.items.filter(c => c.parent_id === id));
      totalPages = response.total_pages;
      page += 1;
    } while (page <= totalPages);

    return items;
  },

  // Получить привязанные продукты контрагента
  getProducts: async (counterpartyId: string, page = 1, size = 10) => {
    const res = await api.get(`/api/v1/counterparties/${counterpartyId}/products`, {
      params: { page, size },
    });
    return res.data;
  },

  unlinkProduct: (counterpartyId: string, productId: string) =>
    api.delete(`/api/v1/counterparties/${counterpartyId}/products/${productId}`),

  linkProduct: async (
    counterpartyId: string,
    data: { product_id: string; serial_number?: string }
  ) => {
    const res = await api.post(`/api/v1/counterparties/${counterpartyId}/products`, data);
    return res.data;
  },

  updateProductLink: async (
    counterpartyId: string,
    linkId: string,
    data: { serial_number?: string | null }
  ) => {
    const res = await api.patch(
      `/api/v1/counterparties/${counterpartyId}/products/${linkId}`,
      data
    );
    return res.data;
  },


    // Добавить контактное лицо
  createContactPerson: async (
    counterpartyId: string,
    data: CreateContactPersonInput,
  ): Promise<Counterparty> => {
    const response = await api.post<Counterparty>(
      `/api/v1/counterparties/${counterpartyId}/contact-persons`,
      data,
    );
    return response.data;
  },

  // Редактировать контактное лицо
  updateContactPerson: async (
    counterpartyId: string,
    contactPersonId: string,
    data: UpdateContactPersonInput,
  ): Promise<Counterparty> => {
    const response = await api.patch<Counterparty>(
      `/api/v1/counterparties/${counterpartyId}/contact-persons/${contactPersonId}`,
      data,
    );
    return response.data;
  },

  // Удалить контактное лицо — этот метод у вас уже был с правильным URL
  deleteContactPerson: async (
    counterpartyId: string,
    contactPersonId: string,
  ): Promise<Counterparty> => {
    const response = await api.delete<Counterparty>(
      `/api/v1/counterparties/${counterpartyId}/contact-persons/${contactPersonId}`,
    );
    return response.data;
  },
};
