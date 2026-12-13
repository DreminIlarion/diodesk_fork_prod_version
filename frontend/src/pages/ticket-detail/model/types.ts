import type { Comment } from '@/entities/types';

export interface NormalizedComments {
  byId: Map<string, Comment>;
  byParent: Map<string, string[]>;
  rootIds: string[];
}
