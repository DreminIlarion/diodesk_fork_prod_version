import { queryOptions } from '@tanstack/react-query';
import { counterpartiesApi } from '@/entities/api/client';
import { collectPages } from '@/shared/lib/pagination';
import type { Product } from './ProductCard';

export type ProductLink = {id:string; product:Product; serial_number:string|null};

export const linkedProducts = (id:string) => queryOptions({
  queryKey: ['counterparties', 'detail', id, 'products', 'all'],
  enabled: Boolean(id),
  queryFn: () => collectPages<ProductLink>((page,size)=>counterpartiesApi.getProducts(id,page,size)),
});

export function matchesProduct({product:p,serial_number}:ProductLink, query:string) {
  return [p.name,p.vendor,p.version,serial_number,p.registration_number]
    .join(' ').toLowerCase().includes(query.trim().toLowerCase());
}
