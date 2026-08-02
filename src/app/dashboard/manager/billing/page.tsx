'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { DataTable, ColumnDef } from '@/components/ui/data-table';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast-context';
import { dataService } from '@/lib/data-service';
import { Invoice, Expense, Event, Student, EventContribution, GeneralIncome } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import {
  Wallet,
  Plus,
  CheckCircle,
  Receipt,
  FileText,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Sparkles,
  PieChart,
  Trash2,
  Paperclip,
  Gift,
  Edit,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  AlertCircle,
  Phone,
  Send,
  UserCheck,
} from 'lucide-react';

const EXPENSE_CATEGORIES = [
  'Staff Salaries',
  'Learning Supplies',
  'Organic Meals',
  'Utilities & Rent',
  'Maintenance',
  'Facility Equipment',
  'Event Expenses',
];

const INCOME_CATEGORIES = [
  'Donation / Grant',
  'Item & Equipment Sale',
  'Facility Rental',
  'Sponsorship',
  'Other Income',
];

export default function UnifiedFinanceHubPage() {
  const { showToast } = useToast();

  // Active Main Tab: 'overview' | 'revenue' | 'unpaid' | 'expenses'
  const [activeTab, setActiveTab] = useState<'overview' | 'revenue' | 'unpaid' | 'expenses'>('overview');

  // Revenue Sub-filter: 'all' | 'invoices' | 'contributions' | 'incomes'
  const [revenueSubFilter, setRevenueSubFilter] = useState<'all' | 'invoices' | 'contributions' | 'incomes'>('all');

  // Expense Sub-filter: 'all' | Category
  const [expenseSubFilter, setExpenseSubFilter] = useState<string>('all');

  // Master Data State
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [contributions, setContributions] = useState<EventContribution[]>([]);
  const [generalIncomes, setGeneralIncomes] = useState<GeneralIncome[]>([]);

  // Search queries
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Forms State
  const [isRevenueModalOpen, setIsRevenueModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isAutoInvoiceModalOpen, setIsAutoInvoiceModalOpen] = useState(false);

  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editingIncome, setEditingIncome] = useState<GeneralIncome | null>(null);

  const [revenueType, setRevenueType] = useState<'invoice' | 'contribution' | 'income'>('invoice');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Auto Invoice Form State
  const now = new Date();
  const [autoMonthName, setAutoMonthName] = useState(`${now.toLocaleString('default', { month: 'long' })} ${now.getFullYear()}`);
  const [autoFeeAmount, setAutoFeeAmount] = useState('15000');
  const [autoClassId, setAutoClassId] = useState('');

  // Form Models
  const [invoiceForm, setInvoiceForm] = useState({
    student_id: '',
    title: '',
    amount: '',
    status: 'paid',
    due_date: new Date().toISOString().split('T')[0],
  });

  const [expenseForm, setExpenseForm] = useState({
    title: '',
    category: 'Learning Supplies',
    amount: '',
    description: '',
    event_id: '',
  });

  const [contribForm, setContribForm] = useState({
    event_id: '',
    student_id: '',
    amount: '',
    notes: '',
  });

  const [incomeForm, setIncomeForm] = useState({
    title: '',
    category: 'Donation / Grant',
    amount: '',
    notes: '',
  });

  // Multiple Receipts State
  const [receiptFiles, setReceiptFiles] = useState<File[]>([]);
  const [receiptPreviews, setReceiptPreviews] = useState<string[]>([]);

  // Action Dialogs State
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [deletingInvoice, setDeletingInvoice] = useState<Invoice | null>(null);
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);
  const [deletingIncome, setDeletingIncome] = useState<GeneralIncome | null>(null);

  // Load All Financial Data
  const loadFinancialData = useCallback(async () => {
    try {
      const [invList, expList, evtList, stuList, contribList, incList, clsList] = await Promise.all([
        dataService.getInvoices(),
        dataService.getExpenses(),
        dataService.getEvents(),
        dataService.getStudents(),
        dataService.getEventContributions(),
        dataService.getGeneralIncomes(),
        dataService.getClasses(),
      ]);
      setInvoices(invList);
      setExpenses(expList);
      setEvents(evtList);
      setStudents(stuList);
      setContributions(contribList);
      setGeneralIncomes(incList);
      setClasses(clsList);
    } catch (err) {
      console.error('[UnifiedFinanceHub] Error loading data:', err);
    }
  }, []);

  useEffect(() => {
    loadFinancialData();
  }, [loadFinancialData]);

  // Financial Metric Calculations
  const totalPaidFees = invoices.filter((i) => i.status === 'paid').reduce((sum, i) => sum + i.amount, 0);
  const totalPendingFees = invoices.filter((i) => i.status === 'pending').reduce((sum, i) => sum + i.amount, 0);
  const totalOverdueFees = invoices.filter((i) => i.status === 'overdue').reduce((sum, i) => sum + i.amount, 0);

  const totalEventCollections = events.reduce((sum, e) => sum + (e.total_collected || 0), 0);
  const totalOtherIncome = generalIncomes.reduce((sum, i) => sum + i.amount, 0);
  const totalRevenues = totalPaidFees + totalEventCollections + totalOtherIncome;

  const totalOperatingCosts = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netPosition = totalRevenues - totalOperatingCosts;

  // Unpaid Defaulters Calculation
  const unpaidStudentsMap = new Map<string, {
    student: Student;
    parent_name: string;
    parent_phone: string;
    totalUnpaid: number;
    pendingInvoices: Invoice[];
  }>();

  invoices.forEach((inv) => {
    if (inv.status === 'pending' || inv.status === 'overdue') {
      const stuId = inv.student_id || inv.student?.id;
      if (!stuId) return;

      const existing = unpaidStudentsMap.get(stuId);
      const studentObj = inv.student || students.find((s) => s.id === stuId) || ({ id: stuId, name: 'Student' } as Student);
      const parentName = inv.parent?.full_name || studentObj.parent_name || 'Parent Guard';
      const parentPhone = inv.parent?.phone || studentObj.parent_phone || '';

      if (existing) {
        existing.totalUnpaid += Number(inv.amount);
        existing.pendingInvoices.push(inv);
      } else {
        unpaidStudentsMap.set(stuId, {
          student: studentObj,
          parent_name: parentName,
          parent_phone: parentPhone,
          totalUnpaid: Number(inv.amount),
          pendingInvoices: [inv],
        });
      }
    }
  });

  const unpaidStudentsList = Array.from(unpaidStudentsMap.values());

  // Auto-Generate Monthly Invoices Submit
  const handleAutoGenerateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await dataService.autoGenerateMonthlyInvoices(
        Number(autoFeeAmount),
        autoMonthName,
        autoClassId || null
      );
      if (res) {
        showToast(
          'Monthly Invoices Generated! 🗓️',
          `Generated ${res.generatedCount} new invoices for ${res.monthName} (LKR ${formatCurrency(Number(autoFeeAmount))}). ${res.skippedCount} students were already billed.`,
          'success'
        );
        await loadFinancialData();
        setIsAutoInvoiceModalOpen(false);
      } else {
        showToast('Error', 'Failed to generate monthly invoices.', 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Send Fee Reminder SMS
  const handleSendFeeReminder = async (item: (typeof unpaidStudentsList)[0]) => {
    const msg = `Preschool Fee Reminder: Dear ${item.parent_name}, student ${item.student.name} has an outstanding unpaid fee of LKR ${formatCurrency(item.totalUnpaid)}. Please settle online via Parent Portal.`;
    const ok = await dataService.sendSMS({ recipient_group: 'parents', message: msg });
    if (ok) {
      showToast('Fee Reminder Sent 📩', `Sent SMS fee reminder to ${item.parent_name} (${item.parent_phone || 'Parent'}).`, 'success');
    } else {
      showToast('SMS Error', 'Could not send SMS reminder.', 'error');
    }
  };

  // Settle All Student Fees
  const handleSettleAllStudentFees = async (item: (typeof unpaidStudentsList)[0]) => {
    setIsSubmitting(true);
    try {
      await Promise.all(item.pendingInvoices.map((inv) => dataService.markInvoicePaid(inv.id)));
      showToast('Fees Settled ✅', `Marked all pending invoices paid for ${item.student.name}.`, 'success');
      await loadFinancialData();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Receipts Select Handler
  const handleReceiptFilesSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setReceiptFiles((prev) => [...prev, ...files]);
    const previews = files.map((f) => URL.createObjectURL(f));
    setReceiptPreviews((prev) => [...prev, ...previews]);
  };

  const removeReceiptFile = (index: number) => {
    setReceiptFiles((prev) => prev.filter((_, i) => i !== index));
    setReceiptPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  // Open Invoice Modal (New or Edit)
  const openInvoiceModal = (inv?: Invoice) => {
    if (inv) {
      setEditingInvoice(inv);
      setInvoiceForm({
        student_id: inv.student_id || inv.student?.id || '',
        title: inv.title,
        amount: String(inv.amount),
        status: inv.status || 'paid',
        due_date: inv.due_date || new Date().toISOString().split('T')[0],
      });
    } else {
      setEditingInvoice(null);
      setInvoiceForm({
        student_id: '',
        title: '',
        amount: '',
        status: 'paid',
        due_date: new Date().toISOString().split('T')[0],
      });
    }
    setRevenueType('invoice');
    setIsRevenueModalOpen(true);
  };

  // Open General Income Modal (New or Edit)
  const openIncomeModal = (inc?: GeneralIncome) => {
    if (inc) {
      setEditingIncome(inc);
      setIncomeForm({
        title: inc.title,
        category: inc.category,
        amount: String(inc.amount),
        notes: inc.notes || '',
      });
    } else {
      setEditingIncome(null);
      setIncomeForm({ title: '', category: 'Donation / Grant', amount: '', notes: '' });
    }
    setRevenueType('income');
    setIsRevenueModalOpen(true);
  };

  // Open Expense Modal (New or Edit)
  const openExpenseModal = (exp?: Expense, defaultCat?: string) => {
    if (exp) {
      setEditingExpense(exp);
      setExpenseForm({
        title: exp.title || '',
        category: exp.category || 'Learning Supplies',
        amount: String(exp.amount || ''),
        description: exp.description || '',
        event_id: exp.event_id || '',
      });
      setReceiptFiles([]);
      const urls = exp.receipt_urls && exp.receipt_urls.length > 0
        ? exp.receipt_urls
        : exp.receipt_url
        ? exp.receipt_url.split(';').filter(Boolean)
        : [];
      setReceiptPreviews(urls);
    } else {
      setEditingExpense(null);
      setExpenseForm({
        title: '',
        category: defaultCat || 'Event Expenses',
        amount: '',
        description: '',
        event_id: '',
      });
      setReceiptFiles([]);
      setReceiptPreviews([]);
    }
    setIsExpenseModalOpen(true);
  };

  // Submit Handlers
  const handleLogOrUpdateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceForm.student_id || !invoiceForm.title || !invoiceForm.amount) {
      showToast('Validation Error', 'Please complete student, title, and amount fields.', 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      const targetDate = invoiceForm.due_date || new Date().toISOString().split('T')[0];
      if (editingInvoice) {
        await dataService.updateInvoice(editingInvoice.id, {
          student_id: invoiceForm.student_id,
          title: invoiceForm.title,
          amount: Number(invoiceForm.amount),
          status: invoiceForm.status as any,
          due_date: targetDate,
        });
        showToast('Fee Record Updated ✅', `Updated successfully.`, 'success');
      } else {
        await dataService.addInvoice({
          student_id: invoiceForm.student_id,
          title: invoiceForm.title,
          amount: Number(invoiceForm.amount),
          status: invoiceForm.status as any,
          due_date: targetDate,
        });
        showToast('Tuition Fee Recorded 🎓', `Recorded ${formatCurrency(Number(invoiceForm.amount))} successfully.`, 'success');
      }
      await loadFinancialData();
      setIsRevenueModalOpen(false);
      setEditingInvoice(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogOrUpdateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseForm.title || !expenseForm.amount) {
      showToast('Validation Error', 'Please enter expense title and amount.', 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      let uploadedUrls: string[] = receiptPreviews.filter((p) => p.startsWith('http') || p.startsWith('data:'));
      if (receiptFiles.length > 0) {
        const newUrls = await dataService.processMultipleFiles(receiptFiles);
        uploadedUrls = [...uploadedUrls, ...newUrls];
      }

      const selectedEventId = expenseForm.event_id || null;

      if (editingExpense) {
        await dataService.updateExpense(editingExpense.id, {
          title: expenseForm.title,
          category: expenseForm.category,
          amount: Number(expenseForm.amount),
          description: expenseForm.description,
          event_id: selectedEventId,
          receipt_urls: uploadedUrls,
        });
        showToast('Expense Updated ✅', `"${expenseForm.title}" updated successfully.`, 'success');
      } else {
        await dataService.addExpense({
          title: expenseForm.title,
          category: expenseForm.category,
          amount: Number(expenseForm.amount),
          description: expenseForm.description,
          event_id: selectedEventId,
          receipt_urls: uploadedUrls,
        });

        if (selectedEventId) {
          const linkedEvent = events.find((evt) => evt.id === selectedEventId);
          if (linkedEvent) {
            const updatedExpTotal = (Number(linkedEvent.total_expenses) || 0) + Number(expenseForm.amount);
            await dataService.updateEvent(linkedEvent.id, {
              total_expenses: updatedExpTotal,
            });
          }
        }

        showToast('Expense Recorded 💸', `Added ${formatCurrency(Number(expenseForm.amount))} under ${expenseForm.category}`, 'success');
      }
      await loadFinancialData();
      setIsExpenseModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribForm.event_id || !contribForm.amount) {
      showToast('Validation Error', 'Please select event and enter contribution amount.', 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      const selStudent = students.find((s) => s.id === contribForm.student_id);
      await dataService.addEventContribution({
        event_id: contribForm.event_id,
        student_id: contribForm.student_id || null,
        student_name: selStudent?.name || null,
        amount: Number(contribForm.amount),
        notes: contribForm.notes,
      });
      showToast('Contribution Logged 🎉', `Recorded ${formatCurrency(Number(contribForm.amount))} for event.`, 'success');
      await loadFinancialData();
      setIsRevenueModalOpen(false);
      setContribForm({ event_id: '', student_id: '', amount: '', notes: '' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogOrUpdateIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incomeForm.title || !incomeForm.amount) {
      showToast('Validation Error', 'Please enter title and amount.', 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      if (editingIncome) {
        await dataService.updateGeneralIncome(editingIncome.id, {
          title: incomeForm.title,
          category: incomeForm.category,
          amount: Number(incomeForm.amount),
          notes: incomeForm.notes,
        });
        showToast('Income Updated ✅', `"${incomeForm.title}" has been updated.`, 'success');
      } else {
        await dataService.addGeneralIncome({
          title: incomeForm.title,
          category: incomeForm.category,
          amount: Number(incomeForm.amount),
          notes: incomeForm.notes,
        });
        showToast('Income Recorded 💵', `Recorded ${formatCurrency(Number(incomeForm.amount))} (${incomeForm.category}).`, 'success');
      }
      await loadFinancialData();
      setIsRevenueModalOpen(false);
      setEditingIncome(null);
      setIncomeForm({ title: '', category: 'Donation / Grant', amount: '', notes: '' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmPayInvoice = async () => {
    if (!payingInvoice) return;
    const ok = await dataService.markInvoicePaid(payingInvoice.id);
    if (ok) {
      showToast('Invoice Paid ✅', `${payingInvoice.invoice_number} marked as PAID.`, 'success');
      await loadFinancialData();
    }
    setPayingInvoice(null);
  };

  const handleConfirmDeleteInvoice = async () => {
    if (!deletingInvoice) return;
    await dataService.deleteInvoice(deletingInvoice.id);
    showToast('Invoice Deleted', `Removed ${deletingInvoice.invoice_number}.`, 'info');
    await loadFinancialData();
    setDeletingInvoice(null);
  };

  const handleConfirmDeleteExpense = async () => {
    if (!deletingExpense) return;
    await dataService.deleteExpense(deletingExpense.id);
    showToast('Expense Deleted', `Removed "${deletingExpense.title}".`, 'info');
    await loadFinancialData();
    setDeletingExpense(null);
  };

  // Master Unified Revenue List
  const masterRevenues = [
    ...invoices.map((inv) => ({
      id: inv.id,
      type: 'invoice' as const,
      title: `Invoice ${inv.invoice_number} — ${inv.student?.name || 'Student'}`,
      subtitle: inv.title,
      category: 'Tuition Fee',
      amount: inv.amount,
      date: inv.due_date,
      status: inv.status,
      rawItem: inv,
    })),
    ...contributions.map((c) => ({
      id: c.id,
      type: 'contribution' as const,
      title: `${c.event_title} Contribution`,
      subtitle: `Donor: ${c.student_name || 'Anonymous Parent'}`,
      category: 'Event Fund',
      amount: c.amount,
      date: c.date,
      status: 'paid',
      rawItem: c,
    })),
    ...generalIncomes.map((inc) => ({
      id: inc.id,
      type: 'income' as const,
      title: inc.title,
      subtitle: inc.notes || 'Miscellaneous Income',
      category: inc.category,
      amount: inc.amount,
      date: inc.date,
      status: 'paid',
      rawItem: inc,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Filtered Revenues
  const filteredRevenues = masterRevenues.filter((rev) => {
    const matchSub =
      revenueSubFilter === 'all' ||
      (revenueSubFilter === 'invoices' && rev.type === 'invoice') ||
      (revenueSubFilter === 'contributions' && rev.type === 'contribution') ||
      (revenueSubFilter === 'incomes' && rev.type === 'income');
    const q = searchQuery.toLowerCase();
    const matchQ = rev.title.toLowerCase().includes(q) || rev.subtitle.toLowerCase().includes(q) || rev.category.toLowerCase().includes(q);
    return matchSub && matchQ;
  });

  // Filtered Expenses
  const filteredExpenses = expenses.filter((e) => {
    const matchCat = expenseSubFilter === 'all' || e.category === expenseSubFilter;
    const q = searchQuery.toLowerCase();
    const matchQ = e.title.toLowerCase().includes(q) || e.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  // Columns for Unified Revenue Table
  const revenueColumns: ColumnDef<(typeof masterRevenues)[0]>[] = [
    {
      key: 'title',
      header: 'Revenue Item & Description',
      render: (rev) => (
        <div>
          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            {rev.type === 'invoice' && <FileText className="w-3.5 h-3.5 text-indigo-500 shrink-0" />}
            {rev.type === 'contribution' && <Sparkles className="w-3.5 h-3.5 text-purple-500 shrink-0" />}
            {rev.type === 'income' && <Gift className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
            {rev.title}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">{rev.subtitle}</div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Source Category',
      render: (rev) => (
        <Badge
          variant={
            rev.type === 'invoice' ? 'info' : rev.type === 'contribution' ? 'purple' : 'success'
          }
        >
          {rev.category}
        </Badge>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (rev) => (
        <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
          +{formatCurrency(rev.amount)}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Date / Due',
      render: (rev) => <span className="text-xs font-mono text-slate-500">{rev.date}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (rev) => {
        if (rev.type === 'invoice') {
          const inv = rev.rawItem as Invoice;
          let variant: 'success' | 'warning' | 'danger' = 'pending' as any;
          if (inv.status === 'paid') variant = 'success';
          else if (inv.status === 'pending') variant = 'warning';
          else if (inv.status === 'overdue') variant = 'danger';
          return <Badge variant={variant}>{inv.status.toUpperCase()}</Badge>;
        }
        return <Badge variant="success">RECEIVED</Badge>;
      },
    },
  ];

  // Columns for Expense Table
  const expenseColumns: ColumnDef<Expense>[] = [
    {
      key: 'title',
      header: 'Expense Title & Attachments',
      render: (exp) => (
        <div>
          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            <span>{exp.title}</span>
            {exp.event_title && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 dark:bg-purple-950/80 text-purple-600 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/80">
                🎉 {exp.event_title}
              </span>
            )}
          </div>
          {exp.description && <div className="text-[10px] text-slate-400 truncate max-w-[220px] mt-0.5">{exp.description}</div>}
          {((exp.receipt_urls && exp.receipt_urls.length > 0) || exp.receipt_url) && (
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              {(exp.receipt_urls && exp.receipt_urls.length > 0
                ? exp.receipt_urls
                : exp.receipt_url
                ? exp.receipt_url.split(';').filter(Boolean)
                : []
              ).map((url, idx) => (
                <a
                  key={idx}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 hover:bg-indigo-100 dark:hover:bg-indigo-900 border border-indigo-200 dark:border-indigo-800/80 px-2 py-0.5 rounded-full inline-flex items-center gap-1 transition-all cursor-pointer shadow-2xs"
                  title="View Receipt Attachment"
                >
                  <Paperclip className="w-3 h-3 text-indigo-500 shrink-0" /> Receipt #{idx + 1}
                </a>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (exp) => (
        <Badge variant={exp.category === 'Event Expenses' ? 'purple' : 'amber'}>
          {exp.category}
        </Badge>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (exp) => <span className="font-bold font-mono text-rose-600 dark:text-rose-400">-{formatCurrency(exp.amount)}</span>,
    },
    {
      key: 'date',
      header: 'Date',
      render: (exp) => <span className="text-xs font-mono text-slate-500">{exp.date}</span>,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Container */}
      <PageHeader
        icon={Wallet}
        title="Financial Ledger & Fee Console"
        subtitle="Executive management console for monthly tuition billing, unpaid student tracking, operational expenses, and revenue reports"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsAutoInvoiceModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer shrink-0"
            >
              <Calendar className="w-4 h-4" /> Auto-Generate Invoices
            </button>

            <button
              onClick={() => {
                setEditingInvoice(null);
                setEditingIncome(null);
                setRevenueType('invoice');
                setIsRevenueModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" /> Record Revenue
            </button>

            <button
              onClick={() => openExpenseModal()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-rose-600/20 transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" /> Record Expense
            </button>
          </div>
        }
      />

      {/* Financial KPI Summary Header Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Net Financial Balance */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span>Net Operating Balance</span>
            {netPosition >= 0 ? (
              <span className="p-1 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                <TrendingUp className="w-4 h-4" />
              </span>
            ) : (
              <span className="p-1 rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
                <TrendingDown className="w-4 h-4" />
              </span>
            )}
          </div>
          <div className={`text-2xl font-black font-mono ${netPosition >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
            {formatCurrency(netPosition)}
          </div>
          <p className="text-[11px] text-slate-400 font-medium">
            Total Revenues ({formatCurrency(totalRevenues)}) - Expenses
          </p>
        </div>

        {/* Card 2: Tuition Fees Paid */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span>Tuition Fees Paid</span>
            <span className="p-1 rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
            {formatCurrency(totalPaidFees)}
          </div>
          <p className="text-[11px] text-slate-400 font-medium">
            {invoices.filter((i) => i.status === 'paid').length} Paid Invoices
          </p>
        </div>

        {/* Card 3: Pending Unpaid Fees & Defaulters */}
        <div
          onClick={() => setActiveTab('unpaid')}
          className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-900/80 shadow-sm space-y-2 cursor-pointer hover:border-amber-500 transition-all"
        >
          <div className="flex items-center justify-between text-xs font-bold text-amber-600 uppercase tracking-wider">
            <span>Unpaid Defaulter Fees</span>
            <span className="p-1 rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
              <AlertCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-amber-600 font-mono">
            {formatCurrency(totalPendingFees + totalOverdueFees)}
          </div>
          <p className="text-[11px] text-slate-400 font-medium flex items-center justify-between">
            <span>{unpaidStudentsList.length} Unpaid Students</span>
            <span className="text-indigo-600 font-bold hover:underline">Track &rarr;</span>
          </p>
        </div>

        {/* Card 4: Operating Expenses */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span>Operating Costs</span>
            <span className="p-1 rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
              <Receipt className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-rose-600 font-mono">
            {formatCurrency(totalOperatingCosts)}
          </div>
          <p className="text-[11px] text-slate-400 font-medium">
            {expenses.length} Recorded Expense Vouchers
          </p>
        </div>
      </div>

      {/* Segmented Console Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 flex-wrap">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-5 py-2.5 rounded-2xl font-extrabold text-xs transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'overview'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <PieChart className="w-4 h-4" /> Financial Overview &amp; Analytics
        </button>

        <button
          onClick={() => setActiveTab('revenue')}
          className={`px-5 py-2.5 rounded-2xl font-extrabold text-xs transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'revenue'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <DollarSign className="w-4 h-4 text-emerald-500" /> Revenue &amp; Income Ledger ({masterRevenues.length})
        </button>

        <button
          onClick={() => setActiveTab('unpaid')}
          className={`px-5 py-2.5 rounded-2xl font-extrabold text-xs transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'unpaid'
              ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <AlertCircle className="w-4 h-4 text-amber-500" /> Unpaid Students &amp; Defaulters ({unpaidStudentsList.length})
        </button>

        <button
          onClick={() => setActiveTab('expenses')}
          className={`px-5 py-2.5 rounded-2xl font-extrabold text-xs transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'expenses'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Receipt className="w-4 h-4 text-rose-500" /> Operating Expenses Ledger ({expenses.length})
        </button>
      </div>

      {/* TAB 1: EXECUTIVE FINANCIAL OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Side-by-Side Financial Activity Feeds */}
            <div className="lg:col-span-8 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-indigo-600" /> Cash Flow Activity Stream
                </span>
                <span className="text-xs font-semibold text-slate-400 font-mono">Latest Inflows &amp; Costs</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Recent Inflows */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                    <ArrowUpRight className="w-4 h-4" /> Recent Revenues
                  </div>
                  <div className="space-y-2">
                    {masterRevenues.slice(0, 4).map((rev) => (
                      <div
                        key={rev.id}
                        className="p-3 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/60 flex items-center justify-between text-xs"
                      >
                        <div className="truncate pr-2">
                          <div className="font-bold text-slate-800 dark:text-white truncate">{rev.title}</div>
                          <div className="text-[10px] text-slate-400">{rev.date}</div>
                        </div>
                        <div className="font-bold text-emerald-600 font-mono shrink-0">+{formatCurrency(rev.amount)}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Outflows */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1">
                    <ArrowDownRight className="w-4 h-4" /> Recent Expenses
                  </div>
                  <div className="space-y-2">
                    {expenses.slice(0, 4).map((exp) => (
                      <div
                        key={exp.id}
                        className="p-3 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/60 flex items-center justify-between text-xs"
                      >
                        <div className="truncate pr-2">
                          <div className="font-bold text-slate-800 dark:text-white truncate">{exp.title}</div>
                          <div className="text-[10px] text-slate-400">{exp.category} · {exp.date}</div>
                        </div>
                        <div className="font-bold text-rose-600 font-mono shrink-0">-{formatCurrency(exp.amount)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Event Ceremonies Fund Cards */}
            <div className="lg:col-span-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" /> Event Funds Progress
              </h3>

              <div className="space-y-4">
                {events.map((evt) => {
                  const studentCount = students.length || 1;
                  const totalTarget = Number(evt.budget || 0) > 0
                    ? Number(evt.budget)
                    : (Number(evt.target_contribution || 0) * studentCount);
                  const collected = Number(evt.total_collected || 0);
                  const pct = totalTarget > 0 ? Math.min(100, Math.round((collected / totalTarget) * 100)) : 0;

                  return (
                    <div key={evt.id} className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between font-semibold">
                        <div className="min-w-0 pr-2">
                          <div className="text-slate-800 dark:text-white font-bold truncate">{evt.title}</div>
                        </div>
                        <div className="font-mono text-purple-600 dark:text-purple-400 font-extrabold text-right shrink-0">
                          {formatCurrency(collected)}
                        </div>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-purple-600 transition-all rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: UNIFIED REVENUE LEDGER */}
      {activeTab === 'revenue' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setRevenueSubFilter('all')}
              className={`px-3 py-1.5 rounded-full font-extrabold text-xs transition-all cursor-pointer ${
                revenueSubFilter === 'all'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              All Inflows ({masterRevenues.length})
            </button>
            <button
              onClick={() => setRevenueSubFilter('invoices')}
              className={`px-3 py-1.5 rounded-full font-extrabold text-xs transition-all cursor-pointer ${
                revenueSubFilter === 'invoices'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              🎓 Tuition Invoices ({invoices.length})
            </button>
          </div>

          <DataTable
            columns={revenueColumns}
            data={filteredRevenues}
            keyExtractor={(rev) => rev.id}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search revenue title, student name, category..."
            emptyMessage="No revenue records match your query."
            actions={(rev) => (
              <>
                {rev.type === 'invoice' && rev.status === 'pending' && (
                  <button
                    onClick={() => setPayingInvoice(rev.rawItem as Invoice)}
                    className="p-1.5 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 hover:bg-emerald-100 transition-colors cursor-pointer"
                    title="Mark Paid"
                  >
                    <CheckCircle className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => {
                    if (rev.type === 'invoice') openInvoiceModal(rev.rawItem as Invoice);
                    else if (rev.type === 'income') openIncomeModal(rev.rawItem as GeneralIncome);
                  }}
                  className="p-1.5 rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 transition-colors cursor-pointer"
                  title="Edit Record"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (rev.type === 'invoice') setDeletingInvoice(rev.rawItem as Invoice);
                    else if (rev.type === 'income') setDeletingIncome(rev.rawItem as GeneralIncome);
                  }}
                  className="p-1.5 rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 hover:bg-rose-100 transition-colors cursor-pointer"
                  title="Delete Record"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          />
        </div>
      )}

      {/* TAB 3: UNPAID STUDENTS & DEFAULTERS TRACKER */}
      {activeTab === 'unpaid' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-amber-50/60 dark:bg-amber-950/30 p-6 rounded-3xl border border-amber-200/80 dark:border-amber-900/80">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-600" /> Unpaid Students &amp; Tuition Defaulters
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Track pending tuition fees, send SMS payment reminders to parents, and settle invoices.
              </p>
            </div>
            <Badge variant="warning">{unpaidStudentsList.length} Students Pending</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {unpaidStudentsList.length === 0 ? (
              <div className="md:col-span-2 p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800">
                <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                <p className="font-bold text-slate-700 dark:text-slate-200">No Unpaid Tuition Fees!</p>
                <p className="text-xs text-slate-400">All enrolled student tuition fees are fully settled.</p>
              </div>
            ) : (
              unpaidStudentsList.map((item) => (
                <div
                  key={item.student.id}
                  className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.student.avatar || 'https://images.unsplash.com/photo-1543332164-6e82f355badc?w=100'}
                          alt={item.student.name}
                          className="w-12 h-12 rounded-full object-cover border-2 border-amber-400"
                        />
                        <div>
                          <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {item.student.name}
                          </h4>
                          <p className="text-xs text-slate-500 font-medium">
                            Parent: <strong className="text-slate-800 dark:text-slate-200">{item.parent_name}</strong>
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-black font-mono text-rose-600 dark:text-rose-400">
                          {formatCurrency(item.totalUnpaid)}
                        </div>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                          {item.pendingInvoices.length} Unpaid {item.pendingInvoices.length === 1 ? 'Invoice' : 'Invoices'}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl text-xs space-y-1.5 border border-slate-100 dark:border-slate-800">
                      {item.pendingInvoices.map((inv) => (
                        <div key={inv.id} className="flex justify-between items-center text-slate-700 dark:text-slate-300">
                          <span className="font-bold truncate">{inv.title}</span>
                          <span className="font-mono font-semibold text-rose-600">{formatCurrency(inv.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {item.parent_phone && (
                      <a
                        href={`tel:${item.parent_phone}`}
                        className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition-colors"
                        title="Call Parent Phone"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      onClick={() => handleSendFeeReminder(item)}
                      className="flex-1 py-2.5 rounded-2xl bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 hover:bg-amber-100 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-amber-200 dark:border-amber-800"
                    >
                      <Send className="w-3.5 h-3.5" /> Send SMS Reminder
                    </button>
                    <button
                      onClick={() => handleSettleAllStudentFees(item)}
                      className="py-2.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Settle All
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: OPERATING EXPENSES LEDGER */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          <DataTable
            columns={expenseColumns}
            data={filteredExpenses}
            keyExtractor={(exp) => exp.id}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search expense title, category..."
            emptyMessage="No expense records match your query."
            actions={(exp) => (
              <>
                <button
                  onClick={() => openExpenseModal(exp)}
                  className="p-1.5 rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 transition-colors cursor-pointer"
                  title="Edit Expense"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeletingExpense(exp)}
                  className="p-1.5 rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 hover:bg-rose-100 transition-colors cursor-pointer"
                  title="Delete Expense"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          />
        </div>
      )}

      {/* AUTO-GENERATE MONTHLY INVOICES MODAL */}
      <Modal
        isOpen={isAutoInvoiceModalOpen}
        onClose={() => setIsAutoInvoiceModalOpen(false)}
        title="Auto-Generate Monthly Fee Invoices"
      >
        <form onSubmit={handleAutoGenerateSubmit} className="space-y-4 text-xs font-medium">
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs border border-indigo-200 dark:border-indigo-800 space-y-1">
            <p className="font-bold">Automated Batch Billing</p>
            <p className="text-[11px] leading-relaxed">
              This action will create a monthly tuition fee invoice for all <strong>{students.length} active enrolled students</strong> who have not yet been billed for the selected month.
            </p>
          </div>

          <div>
            <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">Target Class (Optional)</label>
            <select
              value={autoClassId}
              onChange={(e) => setAutoClassId(e.target.value)}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-slate-900 dark:text-white"
            >
              <option value="">-- All Active Preschool Classes --</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.enrolled_count || 0} students)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">Billing Month &amp; Year</label>
            <input
              type="text"
              required
              value={autoMonthName}
              onChange={(e) => setAutoMonthName(e.target.value)}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-slate-900 dark:text-white"
              placeholder="e.g. August 2026"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">Monthly Fee Amount (LKR)</label>
            <input
              type="number"
              required
              min={100}
              value={autoFeeAmount}
              onChange={(e) => setAutoFeeAmount(e.target.value)}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-slate-900 dark:text-white"
              placeholder="15000"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsAutoInvoiceModalOpen(false)}
              className="px-4 py-2 font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              {isSubmitting ? 'Generating Invoices...' : 'Generate Monthly Invoices'}
            </button>
          </div>
        </form>
      </Modal>

      {/* RECORD REVENUE / INVOICE MODAL */}
      <Modal
        isOpen={isRevenueModalOpen}
        onClose={() => setIsRevenueModalOpen(false)}
        title={editingInvoice ? 'Edit Tuition Fee Record' : 'Record Revenue / Create Invoice'}
      >
        <form onSubmit={handleLogOrUpdateInvoice} className="space-y-4 text-xs font-medium">
          <div>
            <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">Select Student</label>
            <select
              required
              value={invoiceForm.student_id}
              onChange={(e) => setInvoiceForm({ ...invoiceForm, student_id: e.target.value })}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-slate-900 dark:text-white"
            >
              <option value="">-- Choose Student --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.classroom?.name || 'Unassigned'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">Fee Description / Title</label>
            <input
              type="text"
              required
              value={invoiceForm.title}
              onChange={(e) => setInvoiceForm({ ...invoiceForm, title: e.target.value })}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-slate-900 dark:text-white"
              placeholder="e.g. August 2026 Monthly Tuition Fee"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">Amount (LKR)</label>
              <input
                type="number"
                required
                value={invoiceForm.amount}
                onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: e.target.value })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-slate-900 dark:text-white"
                placeholder="15000"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">Payment Status</label>
              <select
                value={invoiceForm.status}
                onChange={(e) => setInvoiceForm({ ...invoiceForm, status: e.target.value })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-slate-900 dark:text-white"
              >
                <option value="paid">Paid (Direct Fee Received)</option>
                <option value="pending">Pending (Issue Unpaid Invoice)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">Due Date</label>
            <input
              type="date"
              value={invoiceForm.due_date}
              onChange={(e) => setInvoiceForm({ ...invoiceForm, due_date: e.target.value })}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-slate-900 dark:text-white"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsRevenueModalOpen(false)}
              className="px-4 py-2 font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : 'Save Tuition Fee'}
            </button>
          </div>
        </form>
      </Modal>

      {/* RECORD EXPENSE MODAL */}
      <Modal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        title={editingExpense ? 'Edit Expense Record' : 'Record Operating Expense'}
      >
        <form onSubmit={handleLogOrUpdateExpense} className="space-y-4 text-xs font-medium">
          <div>
            <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">Expense Title</label>
            <input
              type="text"
              required
              value={expenseForm.title}
              onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-slate-900 dark:text-white"
              placeholder="e.g. Organic Meals / Learning Materials Purchase"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">Category</label>
              <select
                value={expenseForm.category}
                onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-slate-900 dark:text-white"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">Amount (LKR)</label>
              <input
                type="number"
                required
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-slate-900 dark:text-white"
                placeholder="25000"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">Description / Notes</label>
            <textarea
              rows={2}
              value={expenseForm.description}
              onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-slate-900 dark:text-white resize-none"
              placeholder="Vendor details or purchase notes..."
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsExpenseModalOpen(false)}
              className="px-4 py-2 font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20 transition-all cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : 'Save Expense Record'}
            </button>
          </div>
        </form>
      </Modal>

      {/* CONFIRM PAY DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(payingInvoice)}
        onClose={() => setPayingInvoice(null)}
        onConfirm={handleConfirmPayInvoice}
        title="Mark Invoice as Paid?"
        message={`Are you sure you want to mark invoice ${payingInvoice?.invoice_number} (LKR ${formatCurrency(payingInvoice?.amount || 0)}) as PAID?`}
        confirmText="Mark Paid"
        variant="success"
      />

      {/* CONFIRM DELETE DIALOGS */}
      <ConfirmDialog
        isOpen={Boolean(deletingInvoice)}
        onClose={() => setDeletingInvoice(null)}
        onConfirm={handleConfirmDeleteInvoice}
        title="Delete Tuition Invoice?"
        message={`Are you sure you want to delete invoice ${deletingInvoice?.invoice_number}? This cannot be undone.`}
        confirmText="Delete Invoice"
        variant="danger"
      />

      <ConfirmDialog
        isOpen={Boolean(deletingExpense)}
        onClose={() => setDeletingExpense(null)}
        onConfirm={handleConfirmDeleteExpense}
        title="Delete Expense Record?"
        message={`Are you sure you want to delete expense record "${deletingExpense?.title}"?`}
        confirmText="Delete Expense"
        variant="danger"
      />
    </div>
  );
}
