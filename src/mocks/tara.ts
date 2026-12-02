// Tara (N1, R-54, AN-90): returnable packaging types per farm, `TA-` receipts and the balances derived from them, the way
// the prototype's `taraCalc` does it (P:7413-7462, map `wiki/prototype/Materials Tara Logic.md` §1). Mock only: the
// backend owns every figure; the app renders what the API answers (owner rule «the backend calculates everything»).
import { todayIso } from '@/features/plantings';

/** A location: `f:{farmId}` (an orchard store) or `p:{party name}` (a customer / supplier holding our tara). */
export type TaraLocation = `f:${string}` | `p:${string}`;

export type TaraType = {
  id: string;
  farmId: string;
  name: string;
  unit: string;
  /** Qepik per unit; null = no price. */
  price: number | null;
  note: string;
  /** Amortisation life in years (P:7465). */
  lifeYears: number;
  active: boolean;
  /** The `/v1/tara-types` stamps (BW8h4); a seed type has none: the fixtures stamp. */
  createdAt?: string;
  updatedAt?: string;
};

export type TaraKind = 'alis' | 'gonder' | 'qayit' | 'satis' | 'qaldi' | 'itki' | 'kocur' | 'sayim';

export type TaraMove = {
  /** `TA-NNN`. */
  id: string;
  kind: TaraKind;
  typeId: string;
  /** `kocur`: the receiving farm's own type. */
  typeIdTo?: string;
  /** Milli-units; a count holds the SIGNED difference. */
  qtyMilli: number;
  /** A count: the counted figure. */
  totalMilli?: number;
  date: string;
  from: TaraLocation | null;
  to: TaraLocation | null;
  /** Qepik. */
  depozit: number | null;
  /**
   * BR-50 (owner Q460 a, Q467 a): the kassa the deposit moved and the person who took / paid it; a deposit taken (gonder,
   * satış) comes in, one paid back (qayıt, qaldı) goes out. Absent on a seed receipt: its deposit was tracked only.
   */
  depositKassa?: { farmId: string; personId: string };
  note: string;
  /** A transfer back (journal «Qaytarma»). */
  ret?: boolean;
  /** The sale whose tara line wrote it (BR-53): the sale's void takes it back in the same write (owner Q628 a). */
  saleId?: string;
  /** The type's opening stock (a `sayim` in the store): the backend's OPENING kind (BW8h5). */
  opening?: boolean;
  who: string;
  /** When it was written (ISO date-time). */
  createdAt: string;
};

/** A deposit on these kinds is taken from the party (kassa in); on qayıt / qaldı it is paid back (kassa out). */
export const isDepositTaken = (kind: TaraKind) => kind === 'gonder' || kind === 'satis';

/** (mock) the seed types; the prototype has none (owner data only). */
export function seedTaraTypes(): TaraType[] {
  const type = (id: string, farmId: string, name: string, price: number | null, active = true) => ({
    id,
    farmId,
    name,
    unit: 'ədəd',
    price,
    note: '',
    lifeYears: 5,
    active,
  });
  return [
    type('tt-f1-box', 'f1', 'Plastik yeşik', 300),
    type('tt-f1-pallet', 'f1', 'Taxta palet', 1500),
    type('tt-f1-bim', 'f1', 'Bim', 100),
    // An off type without a price or a receipt: the row at .55 opacity and «—» (P:3089, P:3092).
    type('tt-f1-basket', 'f1', 'Köhnə səbət', null, false),
    type('tt-f2-box', 'f2', 'Plastik yeşik', 300),
    type('tt-f2-bim', 'f2', 'Bim', 100),
  ];
}

const BAKI = 'p:Bakı Marketləri ASC' as const;
const AAF = 'p:Aaf Meyvə MMC' as const;
/** The ISO day `days` before today (local), so the ages «bu gün gedib» and «N gündür kənarda» stay reachable. */
const daysAgo = (days: number) => {
  const date = new Date(`${todayIso()}T00:00:00`);
  date.setDate(date.getDate() - days);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};
const FERMER = 'p:Fermer Kooperativi' as const;

/** (mock) one receipt of every kind on Quba Bağı, a stock on Şamaxı Bağı and a transfer each way between them. */
export function seedTaraMoves(): TaraMove[] {
  const who = 'Elçin Şəfa';
  const move = (
    n: number,
    kind: TaraKind,
    typeId: string,
    qty: number,
    date: string,
    from: TaraLocation | null,
    to: TaraLocation | null,
    extra: Partial<TaraMove> = {},
  ): TaraMove => ({
    id: `TA-${String(n).padStart(3, '0')}`,
    kind,
    typeId,
    qtyMilli: qty * 1000,
    date,
    from,
    to,
    depozit: null,
    note: '',
    who,
    createdAt: `${date}T09:00:00`,
    ...extra,
  });
  return [
    move(1, 'alis', 'tt-f1-box', 100, '2026-06-01', null, 'f:f1'),
    move(2, 'alis', 'tt-f1-pallet', 20, '2026-06-01', null, 'f:f1'),
    move(3, 'alis', 'tt-f1-bim', 600, '2026-06-02', null, 'f:f1'),
    move(4, 'gonder', 'tt-f1-box', 50, '2026-08-05', 'f:f1', BAKI, { depozit: 15_000 }),
    move(5, 'gonder', 'tt-f1-pallet', 9, '2026-08-12', 'f:f1', FERMER),
    move(6, 'satis', 'tt-f1-box', 10, '2026-08-20', 'f:f1', FERMER, {
      note: 'Satış yükü ilə — GS-001 · qayıtmır',
    }),
    move(7, 'qayit', 'tt-f1-box', 20, '2026-08-25', BAKI, 'f:f1', { depozit: 6_000 }),
    move(8, 'alis', 'tt-f2-bim', 60, '2026-09-01', null, 'f:f2'),
    move(9, 'itki', 'tt-f1-box', 2, '2026-09-01', 'f:f1', null, { note: 'Sındı' }),
    move(10, 'alis', 'tt-f2-box', 40, '2026-09-02', null, 'f:f2'),
    move(11, 'sayim', 'tt-f1-bim', -20, '2026-09-10', 'f:f1', null, { totalMilli: 580_000 }),
    move(12, 'kocur', 'tt-f1-box', 10, '2026-09-24', 'f:f1', 'f:f2', { typeIdTo: 'tt-f2-box' }),
    move(13, 'kocur', 'tt-f2-bim', 55, '2026-09-24', 'f:f2', 'f:f1', { typeIdTo: 'tt-f1-bim' }),
    move(14, 'qaldi', 'tt-f1-pallet', 1, '2026-10-01', FERMER, null, {
      note: 'Onlarda qaldı — sındırılıb',
    }),
    // A second batch at Bakı sent today: «bu gün gedib», two batches (P:6406-6417).
    move(15, 'gonder', 'tt-f1-box', 5, daysAgo(0), 'f:f1', BAKI),
    // Five small batches at a party under 30 days: no warning, «+ daha 1 partiya» (P:11558-11560).
    ...[20, 16, 12, 8, 4].map((days, index) =>
      move(16 + index, 'gonder', 'tt-f1-bim', 1, daysAgo(days), 'f:f1', AAF),
    ),
    // Six purchases each lost the same day on Şamaxı: 32 receipts in all, so «Bütün bağlar» pages at 30 (P:11584)
    // while no balance moves.
    ...[3, 4, 5, 6, 7, 8].flatMap((day, index) => [
      move(21 + index * 2, 'alis', 'tt-f2-bim', 1, `2026-09-0${String(day)}`, null, 'f:f2'),
      move(22 + index * 2, 'itki', 'tt-f2-bim', 1, `2026-09-0${String(day)}`, 'f:f2', null, {
        note: 'Sınıq',
      }),
    ]),
    // Two yeşik lent to Şamaxı and taken back: the journal's «Qaytarma» (gate B11c G-8); no balance moves.
    move(33, 'kocur', 'tt-f1-box', 2, '2026-09-25', 'f:f1', 'f:f2', { typeIdTo: 'tt-f2-box' }),
    move(34, 'kocur', 'tt-f2-box', 2, '2026-09-26', 'f:f2', 'f:f1', {
      typeIdTo: 'tt-f1-box',
      ret: true,
      note: 'Qaytarma — Quba Bağı-dan köçürülmüş tara',
    }),
  ];
}

const farmOfLoc = (loc: TaraLocation | null) => (loc?.startsWith('f:') ? loc.slice(2) : null);

type Batch = { date: string; qtyMilli: number };

/**
 * `taraCalc` (P:7420-7458): receipts by date then number; physical balances per location × type, the owner-farm shares
 * at a party, open deposits, FIFO batches at a party per owner farm, and the last send dates.
 */
export function taraCalc(moves: TaraMove[], types: TaraType[]) {
  const bal = new Map<string, number>();
  const own = new Map<string, number>(); // `${party}|${typeId}|${farmId}`
  const dep = new Map<string, number>(); // `${party}|${farmId}`
  const batches = new Map<string, Batch[]>(); // `${party}|${typeId}|${farmId}`
  const lastOut = new Map<string, string>(); // party, `${party}|${typeId}`
  const typeFarm = (typeId: string) => types.find((type) => type.id === typeId)?.farmId ?? 'f1';
  const add = (loc: TaraLocation, typeId: string, qty: number) =>
    bal.set(`${loc}|${typeId}`, (bal.get(`${loc}|${typeId}`) ?? 0) + qty);
  const addOwn = (party: string, typeId: string, farmId: string, qty: number) =>
    own.set(`${party}|${typeId}|${farmId}`, (own.get(`${party}|${typeId}|${farmId}`) ?? 0) + qty);
  /** A party gives tara back: the preferred farm's share first, then the others (P:7431-7433), oldest batches first. */
  const takeFromParty = (party: string, typeId: string, qty: number, prefer: string | null) => {
    const farms = [...new Set(types.map((type) => type.farmId))];
    const order = prefer ? [prefer, ...farms.filter((farm) => farm !== prefer)] : farms;
    let rest = qty;
    for (const farm of order) {
      const have = own.get(`${party}|${typeId}|${farm}`) ?? 0;
      const take = Math.min(have, rest);
      if (take <= 0) continue;
      addOwn(party, typeId, farm, -take);
      consume(`${party}|${typeId}|${farm}`, take);
      rest -= take;
    }
    // A shortfall goes negative on the preferred farm, else the type's farm (P:7433).
    if (rest > 0) addOwn(party, typeId, prefer ?? typeFarm(typeId), -rest);
  };
  const consume = (key: string, qty: number) => {
    let rest = qty;
    for (const batch of batches.get(key) ?? []) {
      const take = Math.min(batch.qtyMilli, rest);
      batch.qtyMilli -= take;
      rest -= take;
    }
  };
  const sorted = moves.toSorted(
    (a, b) => a.date.localeCompare(b.date) || Number(a.id.slice(3)) - Number(b.id.slice(3)),
  );
  for (const move of sorted) {
    const q = move.qtyMilli;
    const t = move.typeId;
    if (move.kind === 'alis' && move.to) add(move.to, t, q);
    if (move.kind === 'gonder' && move.from && move.to) {
      add(move.from, t, -q);
      add(move.to, t, q);
      const farm = farmOfLoc(move.from) ?? typeFarm(t);
      addOwn(move.to, t, farm, q);
      const key = `${move.to}|${t}|${farm}`;
      batches.set(key, [...(batches.get(key) ?? []), { date: move.date, qtyMilli: q }]);
      if (move.depozit)
        dep.set(`${move.to}|${farm}`, (dep.get(`${move.to}|${farm}`) ?? 0) + move.depozit);
      lastOut.set(move.to, move.date);
      lastOut.set(`${move.to}|${t}`, move.date);
    }
    if (move.kind === 'qayit' && move.from && move.to) {
      add(move.from, t, -q);
      // A return into another farm lands on its own same-name type (owner Q91 a, gate B11d2 G-3; P:7448).
      add(move.to, move.typeIdTo ?? t, q);
      const farm = farmOfLoc(move.to);
      takeFromParty(move.from, t, q, farm);
      if (move.depozit && farm)
        dep.set(`${move.from}|${farm}`, (dep.get(`${move.from}|${farm}`) ?? 0) - move.depozit);
    }
    // A sale passes the ownership to the buyer: only the orchard goes down (P:7444-7447).
    if (move.kind === 'satis' && move.from) add(move.from, t, -q);
    if ((move.kind === 'qaldi' || move.kind === 'itki') && move.from) {
      add(move.from, t, -q);
      if (move.from.startsWith('p:')) takeFromParty(move.from, t, q, null);
    }
    if (move.kind === 'kocur' && move.from && move.to) {
      add(move.from, t, -q);
      add(move.to, move.typeIdTo ?? t, q);
    }
    if (move.kind === 'sayim' && move.from) {
      add(move.from, t, q);
      // A count at a party moves the type's farm share there too (BW8h6: the party count of `POST /v1/tara-moves/counts`).
      if (move.from.startsWith('p:')) {
        if (q < 0) takeFromParty(move.from, t, -q, typeFarm(t));
        else addOwn(move.from, t, typeFarm(t), q);
      }
    }
  }
  const round = (value: number) => Math.round(value);
  return {
    /** The physical balance of a location (every owner farm). */
    balanceOf: (loc: TaraLocation, typeId: string) => round(bal.get(`${loc}|${typeId}`) ?? 0),
    /** What the in-scope farms own at a party. */
    ownAt: (party: string, typeId: string, farmIds: readonly string[]) =>
      round(farmIds.reduce((sum, farm) => sum + (own.get(`${party}|${typeId}|${farm}`) ?? 0), 0)),
    depositAt: (party: string, farmIds: readonly string[]) =>
      round(farmIds.reduce((sum, farm) => sum + (dep.get(`${party}|${farm}`) ?? 0), 0)),
    batchesAt: (party: string, typeId: string, farmIds: readonly string[]) =>
      farmIds
        .flatMap((farm) => batches.get(`${party}|${typeId}|${farm}`) ?? [])
        .filter((batch) => batch.qtyMilli > 0)
        .toSorted((a, b) => a.date.localeCompare(b.date)),
    lastOutAt: (party: string, typeId?: string) =>
      lastOut.get(typeId ? `${party}|${typeId}` : party) ?? null,
    /** Every location with a balance record, at any figure (the prototype's `bal` keys, P:11497). */
    locations: new Set([...bal.keys()].map((key) => key.slice(0, key.indexOf('|')))),
    /** Every party location that ever held tara. */
    parties: [
      ...new Set(
        [...bal.keys()]
          .map((key) => key.slice(0, key.indexOf('|')))
          .filter((loc) => loc.startsWith('p:')),
      ),
    ] as TaraLocation[],
  };
}
