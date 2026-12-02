import { useState } from 'react';
import { todayIso } from '@/features/plantings';
import type { PaymentPayee } from '../types';
import { PaymentDialog } from './PaymentDialog';
import { SalaryDialog } from './SalaryDialog';

/**
 * A month's salary dialog and, after its «Ödə», the payment of the payee it names (as the Kassa «Bu gün» section).
 * For a screen outside Maliyyə: the alerts' salary row opens it over the alerts page (P:14660, group BF, BF2b).
 */
export function SalaryFlow({
  farmId,
  month,
  onClose,
}: {
  farmId: string;
  month: string;
  onClose: () => void;
}) {
  const [payee, setPayee] = useState<PaymentPayee | null>(null);
  if (payee) return <PaymentDialog payee={payee} onClose={onClose} />;
  return (
    <SalaryDialog
      farmId={farmId}
      month={month}
      today={todayIso()}
      onPay={setPayee}
      onClose={onClose}
    />
  );
}
