import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useEmployeesQuery } from '@/features/field-work';
import { PartyFormDialog, useNewStaff, usePartyPickerQuery } from '@/features/registry';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/format';
import { Field, Input, SearchSelect, Switch } from '@/shared/ui';

/** The alış money fields of the form (P:6244-6275); '' = not picked, the amount '' = the receipt value. */
export type TaraMoneyState = {
  amount: string;
  partyId: string;
  payment: 'PAID' | 'OWED';
  dueDate: string;
  assignedById: string;
  paidById: string;
};

const CONTROL = 'px-[11px] py-[9px] text-[13.5px]';
/** «Nağd» / «Nisyə (veriləcək)» (`_mtSeg`, P:11443, P:6259-6262). */
const segment = (isOn: boolean) =>
  cn(
    'px-4 py-2 text-compact font-bold',
    isOn ? 'bg-brand-600 text-white' : 'bg-surface text-muted',
  );

/**
 * A money toggle row (P:6244-6248, P:6276-6281): the whole row switches, a 36 × 20 switch and the text beside it.
 */
export function MoneyToggleRow({
  text,
  checked,
  onChange,
}: {
  text: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="mb-3 flex w-full cursor-pointer items-start gap-[10px] rounded-control border border-border bg-canvas px-3 py-[10px]">
      {/* 1px down, like the prototype's switch (P:11781, gate G-8). */}
      <span className="mt-px flex flex-none">
        <Switch checked={checked} onCheckedChange={onChange} label={text} size="toggle" />
      </span>
      <span className="text-label leading-[1.45] text-ink-2">{text}</span>
    </label>
  );
}

/**
 * «Cəm məbləğ», «Təchizatçı», «Nağd / Nisyə», the due date and the persons of an alış money record (P:6249-6275,
 * P:11784-11800). The lists are the receipt farm's: registry customers and suppliers by name, the active persons, the
 * payer only with the kassa permission (R-53, AN-91).
 */
export function AlisMoneyBlock({
  farmId,
  value,
  money,
  onChange,
}: {
  farmId: string;
  /** The receipt value (qty × price) in qepik; null without one. */
  value: number | null;
  money: TaraMoneyState;
  onChange: (patch: Partial<TaraMoneyState>) => void;
}) {
  const { t } = useTranslation();
  const hintId = useId();
  const [isFocused, setIsFocused] = useState(false);
  const [isAddingParty, setIsAddingParty] = useState(false);
  const suppliers = usePartyPickerQuery(farmId, 'SUPPLIER');
  const customers = usePartyPickerQuery(farmId, 'CUSTOMER');
  const employees = useEmployeesQuery(farmId);
  // `_taraParties` (P:11457-11461): customers and suppliers, one per name, by name.
  const byName = new Map(
    [...(customers.data ?? []), ...(suppliers.data ?? [])].map((party) => [party.name, party.id]),
  );
  const partyOptions = [...byName]
    .toSorted(([a], [b]) => a.localeCompare(b, 'az'))
    .map(([name, id]) => ({ value: id, label: name }));
  const active = (employees.data ?? []).filter((person) => person.active);
  const toOptions = (people: typeof active) =>
    people.map((person) => ({ value: person.id, label: person.name }));
  const auto = value ? String(value / 100) : '';
  // The field shows the receipt value until a figure is typed; a cleared field falls back to it on leaving (P:11632).
  const shown = isFocused ? money.amount : money.amount || auto;
  const staff = useNewStaff();
  const person =
    (
      key: 'assignedById' | 'paidById',
      options: { value: string; label: string }[],
      handOver = true,
    ) =>
    (control: object) => (
      <SearchSelect
        {...control}
        compact
        inputClassName={CONTROL}
        options={options}
        value={money[key]}
        onChange={(id) => onChange({ [key]: id })}
        placeholder={t('materials.tara.money.personPlaceholder')}
        emptyText={t('materials.tara.move.noPlace')}
        add={staff.add(farmId, handOver ? (id) => onChange({ [key]: id }) : undefined)}
      />
    );

  return (
    <>
      <div className="mb-1 grid grid-cols-2 gap-3">
        <div>
          <Field label={t('materials.tara.money.amount')} size="compact">
            {(control) => (
              <Input
                {...control}
                aria-describedby={hintId}
                type="number"
                min={0}
                className={cn(CONTROL, 'tnum')}
                placeholder={t('materials.tara.money.amountPlaceholder')}
                value={shown}
                onFocus={() => {
                  setIsFocused(true);
                  if (!money.amount) onChange({ amount: auto });
                }}
                onBlur={() => {
                  setIsFocused(false);
                  // An untouched figure stays the automatic one: a later «Say» still moves it.
                  if (money.amount === auto) onChange({ amount: '' });
                }}
                onChange={(event) => onChange({ amount: event.target.value })}
              />
            )}
          </Field>
          <p id={hintId} className="mt-[3px] text-[10px] text-subtle">
            {value
              ? t('materials.tara.money.autoHint', { amount: formatMoney(value) })
              : t('materials.tara.money.noPriceHint')}
          </p>
        </div>
        <Field
          label={t('materials.tara.money.supplier')}
          labelNote={t('materials.tara.money.optional')}
          size="compact"
        >
          {(control) => (
            <SearchSelect
              {...control}
              compact
              inputClassName={CONTROL}
              options={partyOptions}
              value={money.partyId}
              onChange={(partyId) => onChange({ partyId })}
              placeholder={t('materials.tara.money.supplierPlaceholder')}
              emptyText={t('materials.tara.move.noPlace')}
              add={{
                fullLabel: t('materials.tara.money.addSupplier'),
                onFull: () => setIsAddingParty(true),
              }}
            />
          )}
        </Field>
      </div>
      <div className="mb-3 inline-flex overflow-hidden rounded-control border border-border bg-surface">
        {(['PAID', 'OWED'] as const).map((payment) => (
          <button
            key={payment}
            type="button"
            aria-pressed={money.payment === payment}
            onClick={() => onChange({ payment })}
            className={segment(money.payment === payment)}
          >
            {t(`materials.tara.money.pay.${payment}`)}
          </button>
        ))}
      </div>
      {money.payment === 'OWED' && (
        // margin -4px 0 12px (P:6263) + the 1px line box under the prototype's inline date input.
        <div className="-mt-1 mb-[13px]">
          <Field
            label={t('materials.tara.money.due')}
            labelNote={t('materials.tara.money.dueNote')}
            size="compact"
          >
            {(control) => (
              <Input
                {...control}
                type="date"
                className={cn(CONTROL, 'max-w-[260px] tnum')}
                value={money.dueDate}
                onChange={(event) => onChange({ dueDate: event.target.value })}
              />
            )}
          </Field>
        </div>
      )}
      <div className="mb-3 grid grid-cols-2 gap-3">
        <Field label={t('materials.tara.money.assignedBy')} required size="compact">
          {person('assignedById', toOptions(active))}
        </Field>
        {money.payment === 'PAID' && (
          <Field label={t('materials.tara.money.paidBy')} required size="compact">
            {person(
              'paidById',
              toOptions(active.filter((item) => item.canPayOut !== false)),
              false,
            )}
          </Field>
        )}
      </div>
      {isAddingParty && (
        <PartyFormDialog
          open
          onOpenChange={setIsAddingParty}
          type="SUPPLIER"
          farmId={farmId}
          party={null}
          canDelete={false}
          onDelete={() => undefined}
          onSaved={(party) => onChange({ partyId: party.id })}
        />
      )}
      {staff.dialog}
    </>
  );
}
