'use client';

import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { PaymentModal } from '@/components/payment-modal';
import { useToast } from '@/components/ui/toast-context';
import { dataService } from '@/lib/data-service';
import { Invoice } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { CreditCard, Download } from 'lucide-react';

export default function ParentBillingPage() {
  const { showToast } = useToast();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);

  const loadInvoices = React.useCallback(async () => {
    const list = await dataService.getInvoices();
    setInvoices(list);
  }, []);

  React.useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <PageHeader
        icon={CreditCard}
        title="Online Fee Payment Portal"
        subtitle="View and settle student tuition invoices and download official payment receipts"
      />

      <div className="grid grid-cols-1 gap-4">
        {invoices.length > 0 ? (
          invoices.map((inv) => (
            <div
              key={inv.id}
              className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono font-bold text-slate-500">{inv.invoice_number}</span>
                  <Badge variant={inv.status === 'paid' ? 'success' : 'warning'}>
                    {inv.status.toUpperCase()}
                  </Badge>
                </div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">{inv.title}</h4>
                <p className="text-xs text-slate-400">Student: {inv.student?.name} • Due Date: {inv.due_date}</p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">{formatCurrency(inv.amount)}</div>
                  {inv.paid_at && <div className="text-[10px] text-emerald-600 font-bold">Paid on {inv.paid_at}</div>}
                </div>

                {inv.status === 'pending' ? (
                  <button
                    onClick={() => setPayingInvoice(inv)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" /> Pay Gateway
                  </button>
                ) : (
                  <button
                    onClick={() => showToast('Receipt Downloaded', `Receipt for ${inv.invoice_number} generated`, 'info')}
                    className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800">
            No invoices found.
          </div>
        )}
      </div>

      <PaymentModal
        isOpen={Boolean(payingInvoice)}
        onClose={() => setPayingInvoice(null)}
        invoice={payingInvoice}
        onSuccess={async () => {
          const list = await dataService.getInvoices();
          setInvoices(list);
        }}
      />
    </div>
  );
}
