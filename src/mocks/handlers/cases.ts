import { http, HttpResponse } from 'msw';
import type { CaseOut, CaseStatus, PaginatedResponse } from '@/types/api';
import { mockCases } from '../fixtures/cases';
import { delay } from '../delay';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

const PAGE_SIZE = 20;

// Mutable in-session store
const casesStore: CaseOut[] = [...mockCases];

let nextId = casesStore.length + 1;

export const casesHandlers = [
  http.get(`${BASE}/v1/cases`, async ({ request }) => {
    await delay(350);
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page') ?? 1);
    const search = url.searchParams.get('search')?.toLowerCase() ?? '';
    const status = url.searchParams.get('status') as CaseStatus | null;

    let filtered = casesStore;
    if (search) {
      filtered = filtered.filter((c) =>
        (c.patient_code ?? '').toLowerCase().includes(search)
      );
    }
    if (status) {
      filtered = filtered.filter((c) => c.status === status);
    }

    const start = (page - 1) * PAGE_SIZE;
    const items = filtered.slice(start, start + PAGE_SIZE);
    const response: PaginatedResponse<CaseOut> = {
      items,
      total: filtered.length,
      page,
      page_size: PAGE_SIZE,
    };
    return HttpResponse.json(response);
  }),

  http.get(`${BASE}/v1/cases/:id`, async ({ params }) => {
    await delay(250);
    const found = casesStore.find((c) => c.id === params.id);
    if (!found) return HttpResponse.json({ detail: 'Case not found' }, { status: 404 });
    return HttpResponse.json(found);
  }),

  http.post(`${BASE}/v1/cases`, async ({ request }) => {
    await delay(400);
    const body = (await request.json()) as { patient_code: string; notes?: string | null };
    const now = new Date().toISOString();
    const newCase: CaseOut = {
      id: `case-${nextId++}`,
      created_by: 'user-1',
      patient_code: body.patient_code,
      notes: body.notes ?? null,
      status: 'open',
      upload_count: 0,
      created_at: now,
      updated_at: now,
    };
    casesStore.unshift(newCase);
    return HttpResponse.json(newCase, { status: 201 });
  }),

  http.patch(`${BASE}/v1/cases/:id`, async ({ params, request }) => {
    await delay(400);
    const index = casesStore.findIndex((c) => c.id === params.id);
    if (index === -1) return HttpResponse.json({ detail: 'Case not found' }, { status: 404 });
    const body = (await request.json()) as { notes?: string | null };
    casesStore[index] = {
      ...casesStore[index],
      notes: body.notes !== undefined ? (body.notes ?? null) : casesStore[index].notes,
      updated_at: new Date().toISOString(),
    };
    return HttpResponse.json(casesStore[index]);
  }),

  http.delete(`${BASE}/v1/cases/:id`, async ({ params }) => {
    await delay(350);
    const index = casesStore.findIndex((c) => c.id === params.id);
    if (index === -1) return HttpResponse.json({ detail: 'Case not found' }, { status: 404 });
    casesStore.splice(index, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];
