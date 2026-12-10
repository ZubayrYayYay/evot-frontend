import { EMPTY, Observable, expand, map, reduce } from 'rxjs';

export interface BudgetPage<T> { items: T[]; total: number; }
/** Follow pagination so selectors never silently omit budgets after the first page. */
export function allBudgetOptions<T>(fetch: (page: number) => Observable<BudgetPage<T>>): Observable<T[]> {
  return fetch(1).pipe(
    map(result => ({ ...result, page: 1, seen: result.items.length })),
    expand(result => result.items.length && result.seen < result.total
      ? fetch(result.page + 1).pipe(map(next => ({ ...next, page: result.page + 1, seen: result.seen + next.items.length }))) : EMPTY),
    reduce((items, result) => [...items, ...result.items], [] as T[]),
  );
}
export function budgetError(error: any, fallback: string): string {
  if (error.status === 403) return 'You do not have permission to perform this action.';
  return error.error?.errors ? Object.values(error.error.errors).flat().join(' ')
    : error.error?.error || error.error?.message || fallback;
}
export const moneyPattern = /^\d+(\.\d{1,2})?$/;
export const signedMoneyPattern = /^-?\d+(\.\d{1,2})?$/;
export const cents = (value: unknown) => Math.round(Number(value || 0) * 100);

export interface BudgetParent {
  id: number; label: string; available: number;
}
export interface AllocationRow {
  id: number; parentId: number; sectorId?: number; code: string; name: string;
  parent: string; year?: number; amount: number; used: number; remaining: number;
  notes: string; references: number;
}
export interface ApplicationRecord {
  id: number; application_number: string; title: string; justification: string;
  requested_amount: string | number; paid_amount?: string | number; status: 'pending' | 'approved' | 'rejected';
  reviewer_remarks?: string; document_path?: string; created_at: string;
  user?: { name: string };
  sector_allocation?: { sector?: { name: string }; vot_allocation?: { vot_code: string; name: string; master_fund?: { name: string; fiscal_year: number } } };
}
