import api from './transport';

// API для Коррекции текста
export const proofreadingApi = {
  spellCheck: async (text: string) => {
    const response = await api.post('/api/v1/spellchecking', { text });
    return response.data;
  }
};
