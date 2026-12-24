import { http, HttpResponse } from 'msw';
import type { Parcel } from '@/features/land';
import { db } from '@/mocks/db';
import { parcelFigures } from '@/mocks/land';
import { treeFiguresOf } from '@/mocks/plantings';
import { env } from '@/shared/config/env';
import { server } from './server';

const PASS = 'x-test-pass';
const NOT_PARCELS = ['groups', 'variety-finder', 'export'];

/** The keys the app shows and the backend does not send yet (request R-2, docs/backend/sync-2026-12/b1.md). */
function requestedKeys(id: string) {
  const parcel = db.parcels.find((item) => item.id === id)!;
  const { rowSpacingCm, treeSpacingCm } = parcel;
  return {
    rowLengthCm: parcelFigures(parcel).rowLengthCm,
    isBelowCapacity: treeFiguresOf(parcel, db.plantings, db.losses).isBelowCapacity,
    densityPerHa:
      rowSpacingCm > 0 && treeSpacingCm > 0
        ? Math.round(100_000_000 / (rowSpacingCm * treeSpacingCm))
        : null,
  };
}

/** The mock's parcel reads with the R-2 keys on top, for the tests of the cells that show them. */
export function serveRequestedParcelKeys() {
  const answer = async (request: Request) => {
    if (request.headers.get(PASS)) return undefined;
    const headers = new Headers(request.headers);
    headers.set(PASS, '1');
    const real = await fetch(request.url, { headers });
    const body = (await real.json()) as { data?: Parcel | Parcel[] };
    const { data } = body;
    if (!data) return HttpResponse.json(body, { status: real.status });
    const add = (row: Parcel) => ({ ...row, ...requestedKeys(row.id) });
    return HttpResponse.json({ ...body, data: Array.isArray(data) ? data.map(add) : add(data) });
  };
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parcels`, ({ request }) => answer(request)),
    http.get(`${env.apiBaseUrl}/v1/parcels/:id`, ({ request, params }) =>
      NOT_PARCELS.includes(String(params.id)) ? undefined : answer(request),
    ),
  );
}
