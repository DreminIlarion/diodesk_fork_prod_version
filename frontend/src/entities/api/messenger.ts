import api from './transport';

export interface Employee {
  id: string;
  name: string;
}

export interface Destination {
  id: string;
  name: string;
  type: 'direct' | 'group';
  peer_id: string | null;
}

export interface ChatState {
  enabled: boolean;
  restricted: boolean;
  actor_id: string | null;
  participants: Employee[];
  url: string | null;
}

interface ChatLink {
  url: string;
}

type ShareRequest = {
  client_message_id: string;
  comment: string;
} & ({ peer_id: string } | { conversation_id: string });

const path = (id: string) => `/api/v1/tickets/${id}/messenger`;

export const messengerApi = {
  async chat(id: string, signal: AbortSignal) {
    const response = await api.get<ChatState>(`${path(id)}/chat`, { signal });
    return response.data;
  },

  async conversations(id: string, signal: AbortSignal) {
    const response = await api.get<Destination[]>(`${path(id)}/conversations`, { signal });
    return response.data;
  },

  async staff(id: string, q: string, signal: AbortSignal) {
    const response = await api.get<Employee[]>(`${path(id)}/staff`, { params: { q }, signal });
    return response.data;
  },

  async share(id: string, data: ShareRequest) {
    const response = await api.post<ChatLink>(`${path(id)}/share`, data);
    return response.data;
  },

  async createChat(id: string, participantIds: string[]) {
    const response = await api.post<ChatLink>(`${path(id)}/chat`, {
      participant_ids: participantIds,
    });
    return response.data;
  },
};
