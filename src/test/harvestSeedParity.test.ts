// Gate BG3 G-26 (docs/inventory/gates/bg3-land-plantings.md): one season, one harvest. The finance maya read (sums of the
// completed harvest work entries), the plantings parcel summary (the Kvartallar list, card and close check) and the
// backend golden data `SEASON_MAYA` must give the same kilograms per sort and per kvartal; on 2026-12-02 they gave
// Golden 3,5 t / 5 t / 5 t and Redhaven 0 / 4 t / 4 t. Mock seed only: the backend reads one harvest store.
import { SEASON_MAYA } from '@/mocks/plantings';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

const v1 = `${env.apiBaseUrl}/v1`;

async function read<T>(path: string) {
  const user = USERS.find((item) => item.email === 'sahib@shoomla.az')!;
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  expect(response.status).toBe(200);
  return ((await response.json()) as { data: T }).data;
}

type MayaRead = {
  lines: { parcelId: string; varietyId: string | null; harvestGram: number }[];
  varieties: { varietyId: string; harvestGram: number }[];
};
type Summary = {
  parcelId: string;
  maturity: 'YOUNG' | 'MATURE' | null;
  varietyHarvest: { varietyId: string; harvestGram: number }[];
};

const nonZero = (pairs: [string, number][]) =>
  Object.fromEntries(
    pairs.filter(([, gram]) => gram > 0).toSorted(([a], [b]) => a.localeCompare(b)),
  );

test.each(Object.keys(SEASON_MAYA))(
  'BG3 G-26 %s: finance maya, plantings summary and the golden data give one harvest per sort and per kvartal',
  async (seasonId) => {
    const golden = SEASON_MAYA[seasonId]!;
    const sorts = golden.varieties.map((row) => row.varietyId);
    const maya = await read<MayaRead>(`/finance/maya?farmId=f1&seasonId=${seasonId}`);
    const summaries = await read<Summary[]>('/plantings/parcel-summary?farmId=f1&limit=100');

    // Per sort: the mature harvest of the golden data.
    const goldenBySort = nonZero(golden.varieties.map((row) => [row.varietyId, row.harvestGram]));
    expect(nonZero(maya.varieties.map((row) => [row.varietyId, row.harvestGram]))).toEqual(
      goldenBySort,
    );
    const mature = summaries.filter((row) => row.maturity === 'MATURE');
    const plantingsBySort = new Map<string, number>();
    for (const row of mature)
      for (const item of row.varietyHarvest)
        if (sorts.includes(item.varietyId))
          plantingsBySort.set(
            item.varietyId,
            (plantingsBySort.get(item.varietyId) ?? 0) + item.harvestGram,
          );
    expect(nonZero([...plantingsBySort])).toEqual(goldenBySort);

    // Per kvartal and sort: the finance lines and the plantings summary name the same kilograms.
    const key = (parcelId: string, varietyId: string) => `${parcelId}|${varietyId}`;
    expect(
      nonZero(
        maya.lines.flatMap((line) =>
          line.varietyId
            ? [[key(line.parcelId, line.varietyId), line.harvestGram] as [string, number]]
            : [],
        ),
      ),
    ).toEqual(
      nonZero(
        mature.flatMap((row) =>
          row.varietyHarvest
            .filter((item) => sorts.includes(item.varietyId))
            .map(
              (item) => [key(row.parcelId, item.varietyId), item.harvestGram] as [string, number],
            ),
        ),
      ),
    );
  },
);
