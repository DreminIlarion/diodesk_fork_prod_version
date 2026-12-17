import api from './transport';

// ═══════════════════════════════════════════════════════════════
// FEEDBACKS API
// ═══════════════════════════════════════════════════════════════

export interface Feedback {
  id: string;
  created_at: string;
  updated_at: string;
  ticket_id: string;
  author_id: string;
  rating: number;
  comment: string;
}

export interface FeedbackCreateInput {
  ticket_id: string;
  rating: number;
  comment: string;
}

export interface FeedbackUpdateInput {
  rating?: number;
  comment?: string;
}

export interface FeedbackListResponse {
  page: number;
  size: number;
  total_items: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
  items: Feedback[];
}

export const feedbacksApi = {
  create: async (data: FeedbackCreateInput): Promise<Feedback> => {
    const res = await api.post('/api/v1/feedbacks', data);
    return res.data;
  },

  getAll: async (
    page = 1,
    size = 10,
    filters?: { rating?: number; ticketId?: string; author_id?: string }
  ): Promise<FeedbackListResponse> => {
    const params: Record<string, any> = { page, size };
    if (filters?.rating) params.rating = filters.rating;
    if (filters?.ticketId) params.ticketId = filters.ticketId;
    if (filters?.author_id) params.author_id = filters.author_id;
    const res = await api.get('/api/v1/feedbacks', { params });
    return res.data;
  },

  getMy: async (page = 1, size = 12) => {
    const response = await api.get(`/api/v1/feedbacks/my`, {
      params: { page, size },
    });
    return response.data;
  },

  update: async (id: string, data: FeedbackUpdateInput): Promise<Feedback> => {
    const res = await api.patch(`/api/v1/feedbacks/${id}`, data);
    return res.data;
  },

  delete: async (id: string): Promise<Feedback> => {
    const res = await api.delete(`/api/v1/feedbacks/${id}`);
    return res.data;
  },
};
