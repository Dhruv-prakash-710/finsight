import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Sparkles } from 'lucide-react';
import { transactionsApi } from '@/api/endpoints';
import { getApiErrorMessage } from '@/api/client';
import { useToast } from '@/context/ToastContext';
import type { Category, PaymentMethod, Transaction, TransactionType } from '@/types';
import { formatCurrency, formatPaymentMethod } from '@/utils/format';
import { Button } from '@/components/ui/Button';
import { Input, Label, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'CREDIT_CARD',
  'DEBIT_CARD',
  'NET_BANKING',
  'CASH',
  'WALLET',
  'BANK_TRANSFER',
  'OTHER',
];

const txSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  type: z.enum(['INCOME', 'EXPENSE']),
  categoryId: z.string().uuid('Please select a category'),
  transactionDate: z.string().min(1, 'Date is required'),
  paymentMethod: z.enum([
    'UPI',
    'CREDIT_CARD',
    'DEBIT_CARD',
    'NET_BANKING',
    'CASH',
    'WALLET',
    'BANK_TRANSFER',
    'OTHER',
  ]),
  merchantName: z.string().optional(),
  description: z.string().optional(),
});

type TxForm = z.infer<typeof txSchema>;

export function TransactionModal({
  open,
  onOpenChange,
  editingTx,
  categories,
  currency,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTx: Transaction | null;
  categories: Category[];
  currency: string;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const [aiPrediction, setAiPrediction] = useState<{
    predictedCategory: string;
    confidence: number;
    method: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TxForm>({
    resolver: zodResolver(txSchema),
  });

  const watchedType = watch('type');
  const watchedTitle = watch('title');
  const watchedMerchant = watch('merchantName');
  const watchedDescription = watch('description');

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setAiPrediction(null);
    if (editingTx) {
      reset({
        title: editingTx.title,
        amount: editingTx.amount,
        type: editingTx.type,
        categoryId: editingTx.categoryId,
        transactionDate: editingTx.transactionDate.slice(0, 10),
        paymentMethod: editingTx.paymentMethod,
        merchantName: editingTx.merchantName ?? '',
        description: editingTx.description ?? '',
      });
    } else {
      const defaultExpenseCat = categories.find((c) => c.type === 'EXPENSE');
      reset({
        title: '',
        amount: undefined as unknown as number,
        type: 'EXPENSE',
        categoryId: defaultExpenseCat?.id ?? '',
        transactionDate: new Date().toISOString().slice(0, 10),
        paymentMethod: 'UPI',
        merchantName: '',
        description: '',
      });
    }
  }, [open, editingTx, categories, reset]);

  const categorizeMutation = useMutation({
    mutationFn: transactionsApi.categorize,
    onSuccess: (res) => {
      setAiPrediction({
        predictedCategory: res.predictedCategory,
        confidence: res.confidence,
        method: res.method,
      });
      if (res.matchedCategoryId) {
        setValue('categoryId', res.matchedCategoryId);
      }
      toast({
        title: `Predicted: ${res.predictedCategory}`,
        description: `${Math.round(res.confidence * 100)}% confidence`,
        variant: 'info',
      });
    },
  });

  const filteredCategories = categories.filter((c) => c.type === watchedType);

  const onSubmit = async (values: TxForm) => {
    setFormError(null);
    try {
      const payload = {
        ...values,
        transactionDate: new Date(values.transactionDate).toISOString(),
        merchantName: values.merchantName || null,
        description: values.description || null,
        ...(aiPrediction
          ? {
              aiPredictedCategory: aiPrediction.predictedCategory,
              aiConfidence: aiPrediction.confidence,
            }
          : {}),
      };
      if (editingTx) {
        await transactionsApi.update(editingTx.id, payload);
        toast({ title: 'Transaction updated', description: values.title });
      } else {
        await transactionsApi.create(payload);
        toast({
          title: 'Transaction created',
          description: `${values.title} (${formatCurrency(values.amount, currency)})`,
        });
      }
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={editingTx ? 'Edit Transaction' : 'New Transaction'}
      description="Use Auto-Categorize to classify via Scikit-learn & keyword rules."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#EF4444]">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="tx-type">Type</Label>
            <Select
              id="tx-type"
              {...register('type')}
              onChange={(e) => {
                const newType = e.target.value as TransactionType;
                setValue('type', newType);
                const firstMatch = categories.find((c) => c.type === newType);
                if (firstMatch) setValue('categoryId', firstMatch.id);
              }}
            >
              <option value="EXPENSE">Expense</option>
              <option value="INCOME">Income</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="tx-amount">Amount ({currency})</Label>
            <Input id="tx-amount" type="number" step="0.01" placeholder="450.00" {...register('amount')} />
            {errors.amount && <p className="mt-1 text-xs text-[#EF4444]">{errors.amount.message}</p>}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="tx-title">Title</Label>
            {watchedType === 'EXPENSE' && (
              <button
                type="button"
                onClick={() => {
                  if (!watchedTitle?.trim()) return;
                  categorizeMutation.mutate({
                    title: watchedTitle,
                    merchantName: watchedMerchant || undefined,
                    description: watchedDescription || undefined,
                  });
                }}
                className="mb-1 inline-flex items-center gap-1 rounded-lg bg-[#EEF2FF] px-2 py-0.5 text-xs font-medium text-[#635BFF] transition-colors hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {categorizeMutation.isPending ? 'Predicting...' : 'Auto-Categorize'}
              </button>
            )}
          </div>
          <Input
            id="tx-title"
            placeholder="e.g., Swiggy order 450, Uber ride 220"
            {...register('title')}
          />
          {errors.title && <p className="mt-1 text-xs text-[#EF4444]">{errors.title.message}</p>}
        </div>

        {aiPrediction && (
          <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-[#EEF2FF]/70 px-3 py-2 text-xs dark:border-indigo-900 dark:bg-indigo-950/40">
            <span>
              Predicted: <strong>{aiPrediction.predictedCategory}</strong> (
              {Math.round(aiPrediction.confidence * 100)}% confidence)
            </span>
            <span className="text-[11px] text-[#64748B]">{aiPrediction.method}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="tx-category">Category</Label>
            <Select id="tx-category" {...register('categoryId')}>
              <option value="">Select category</option>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            {errors.categoryId && (
              <p className="mt-1 text-xs text-[#EF4444]">{errors.categoryId.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="tx-date">Date</Label>
            <Input id="tx-date" type="date" {...register('transactionDate')} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="tx-method">Payment Method</Label>
            <Select id="tx-method" {...register('paymentMethod')}>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {formatPaymentMethod(pm)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="tx-merchant">Merchant Name</Label>
            <Input id="tx-merchant" placeholder="Swiggy, Amazon..." {...register('merchantName')} />
          </div>
        </div>

        <div>
          <Label htmlFor="tx-desc">Description (Optional)</Label>
          <Input id="tx-desc" placeholder="Notes about this transaction" {...register('description')} />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {editingTx ? 'Save Changes' : 'Create Transaction'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
