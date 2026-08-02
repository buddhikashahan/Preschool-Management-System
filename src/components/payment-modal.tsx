'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Invoice } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { useToast } from '@/components/ui/toast-context';
import { dataService } from '@/lib/data-service';
import confetti from 'canvas-confetti';
import { CreditCard, Landmark, ShieldCheck, CheckCircle2, Lock, Download, Printer } from 'lucide-react';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
  onSuccess?: () => void;
}

export function PaymentModal({ isOpen, onClose, invoice, onSuccess }: PaymentModalProps) {
  const { showToast } = useToast();
  const [payMethod, setPayMethod] = useState<'card' | 'bank'>('card');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8892');
  const [cardHolder, setCardHolder] = useState('Kavinda Fernando');
  const [expiry, setExpiry] = useState('11/28');
  const [cvv, setCvv] = useState('492');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaidSuccess, setIsPaidSuccess] = useState(false);

  if (!invoice) return null;

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    await dataService.markInvoicePaid(invoice.id);
    setIsProcessing(false);
    setIsPaidSuccess(true);

    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.6 },
    });

    showToast('Payment Completed! 🎉', `Successfully paid ${formatCurrency(invoice.amount)} for ${invoice.invoice_number}`, 'success');
    if (onSuccess) onSuccess();
  };

  const handleResetClose = () => {
    setIsPaidSuccess(false);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleResetClose} maxWidth="md">
      {!isPaidSuccess ? (
        <div>
          {/* Header */}
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                {invoice.invoice_number}
              </span>
              <h3 className="text-xl font-bold text-slate-800 dark:text-white">Online Payment Gateway</h3>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 block">Total Due</span>
              <span className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {formatCurrency(invoice.amount)}
              </span>
            </div>
          </div>

          {/* Payment Method Switcher */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => setPayMethod('card')}
              className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                payMethod === 'card'
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <CreditCard className="w-4 h-4" /> Credit / Debit Card
            </button>
            <button
              type="button"
              onClick={() => setPayMethod('bank')}
              className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                payMethod === 'bank'
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Landmark className="w-4 h-4" /> Online Bank Transfer
            </button>
          </div>

          <form onSubmit={handlePay} className="space-y-4">
            {payMethod === 'card' ? (
              <>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Cardholder Name</label>
                  <input
                    type="text"
                    required
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Card Number</label>
                  <input
                    type="text"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Expiry Date</label>
                    <input
                      type="text"
                      required
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">CVV Code</label>
                    <input
                      type="password"
                      required
                      maxLength={4}
                      value={cvv}
                      onChange={(e) => setCvv(e.target.value)}
                      className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                <div className="font-bold text-slate-800 dark:text-white">Direct Bank Transfer Details</div>
                <p>Bank: <strong>Commercial Bank of Ceylon (Rajagiriya Branch)</strong></p>
                <p>Account Name: <strong>Prathibha Early Learning Centers Ltd</strong></p>
                <p>Account No: <strong>800-459201-01</strong></p>
                <p className="text-slate-500 italic">Reference: Write invoice # {invoice.invoice_number} in transfer slip description.</p>
              </div>
            )}

            <div className="pt-2 flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-emerald-500" /> 256-Bit SSL Encrypted
              </span>
              <span>LKR Gateway</span>
            </div>

            <div className="pt-3 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleResetClose}
                className="px-4 py-2.5 rounded-xl font-medium text-xs text-slate-600 bg-slate-100 hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isProcessing}
                className="px-6 py-2.5 rounded-xl font-bold text-xs text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200"
              >
                {isProcessing ? 'Processing Transaction...' : `Pay ${formatCurrency(invoice.amount)} Now`}
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* Paid Digital Receipt */
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-md">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 uppercase">
              Payment Completed
            </span>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
              Official Payment Receipt
            </h3>
            <p className="text-xs text-slate-500">Transaction Ref: TRX-{Math.random().toString(36).substring(2, 8).toUpperCase()}</p>
          </div>

          <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800 text-left text-xs space-y-2 border border-slate-200 dark:border-slate-700">
            <div className="flex justify-between">
              <span className="text-slate-500">Invoice Number:</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">{invoice.invoice_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Paid For:</span>
              <span className="font-bold text-slate-900 dark:text-white">{invoice.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Student:</span>
              <span className="font-bold text-slate-900 dark:text-white">{invoice.student?.name}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 font-bold text-sm">
              <span>Amount Paid:</span>
              <span className="text-emerald-600">{formatCurrency(invoice.amount)}</span>
            </div>
          </div>

          <div className="pt-2 flex justify-center gap-3">
            <button
              onClick={() => {
                showToast('Print Receipt', 'Printing official receipt...', 'info');
                window.print();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
            >
              <Printer className="w-4 h-4" /> Print Receipt
            </button>
            <button
              onClick={handleResetClose}
              className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
