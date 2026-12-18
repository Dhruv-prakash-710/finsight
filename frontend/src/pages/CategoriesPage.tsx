import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { categoriesApi } from '@/api/endpoints';
import { getApiErrorMessage } from '@/api/client';
import { useToast } from '@/context/ToastContext';
import type { Category, TransactionType } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { CategoryBadge, getCategoryIcon } from '@/components/ui/CategoryBadge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input, Label, Select } from '@/components/ui/Input';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Modal } from '@/components/ui/Modal';
import { ErrorState } from '@/components/ui/States';

const ICON_OPTIONS = [
  'utensils',
  'car',
  'shopping-bag',
  'film',
  'heart-pulse',
  'graduation-cap',
  'home',
  'zap',
  'plane',
  'sparkles',
  'repeat',
  'briefcase',
  'laptop',
  'wallet',
  'tag',
];

export function CategoriesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [filterType, setFilterType] = useState<'ALL' | TransactionType>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [color, setColor] = useState('#635BFF');
  const [icon, setIcon] = useState('tag');
  const [formError, setFormError] = useState<string | null>(null);

  const { data: categories = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  });

  const createMutation = useMutation({
    mutationFn: categoriesApi.create,
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
      setModalOpen(false);
      toast({ title: 'Category created', description: created.name });
    },
    onError: (err) => setFormError(getApiErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Category> }) =>
      categoriesApi.update(id, payload),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
      setModalOpen(false);
      toast({ title: 'Category updated', description: updated.name });
    },
    onError: (err) => setFormError(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: categoriesApi.remove,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
      setDeleteTarget(null);
      toast({ title: 'Category deleted', variant: 'info' });
    },
    onError: (err) => {
      setDeleteTarget(null);
      toast({ title: 'Cannot delete category', description: getApiErrorMessage(err), variant: 'error' });
    },
  });

  const openCreate = () => {
    setEditing(null);
    setName('');
    setType('EXPENSE');
    setColor('#635BFF');
    setIcon('tag');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setName(c.name);
    setType(c.type);
    setColor(c.color);
    setIcon(c.icon);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Category name is required.');
      return;
    }
    if (editing) {
      updateMutation.mutate({ id: editing.id, payload: { name: name.trim(), type, color, icon } });
    } else {
      createMutation.mutate({ name: name.trim(), type, color, icon });
    }
  };

  const visible = categories.filter((c) => filterType === 'ALL' || c.type === filterType);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Categories
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Organize expenses and income with 16 built-in categories and custom tags.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1 dark:border-slate-800 dark:bg-[#172033]">
            {(['ALL', 'EXPENSE', 'INCOME'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  filterType === t
                    ? 'bg-[#635BFF] text-white'
                    : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                }`}
              >
                {t === 'ALL' ? 'All' : t === 'EXPENSE' ? 'Expense' : 'Income'}
              </button>
            ))}
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> New Category
          </Button>
        </div>
      </div>

      {isLoading ? (
        <LoadingSkeleton variant="cards" />
      ) : isError ? (
        <ErrorState message="Unable to load categories." onRetry={() => void refetch()} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((c) => {
            const Icon = getCategoryIcon(c.icon);
            return (
              <Card key={c.id} className="flex flex-col justify-between">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${c.color}18`, color: c.color }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <Badge variant={c.type === 'INCOME' ? 'success' : 'neutral'}>
                      {c.type}
                    </Badge>
                  </div>

                  <h3 className="mt-4 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {c.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {c.isDefault ? 'System default category' : 'Custom user category'}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 dark:border-slate-800">
                    <Link
                      to={`/transactions?categoryId=${c.id}`}
                      className="text-xs font-medium text-[#635BFF] hover:underline"
                    >
                      View transactions →
                    </Link>

                    {!c.isDefault && (
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(c)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(c)}>
                          <Trash2 className="h-3.5 w-3.5 text-[#EF4444]" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? 'Edit Custom Category' : 'Create Custom Category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#EF4444]">
              {formError}
            </div>
          )}

          <div>
            <Label htmlFor="cat-name">Category Name</Label>
            <Input
              id="cat-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Pet Care, Side Hustle"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cat-type">Type</Label>
              <Select
                id="cat-type"
                value={type}
                onChange={(e) => setType(e.target.value as TransactionType)}
              >
                <option value="EXPENSE">Expense</option>
                <option value="INCOME">Income</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="cat-color">Accent Color</Label>
              <Input
                id="cat-color"
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="p-1"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="cat-icon">Icon</Label>
            <Select id="cat-icon" value={icon} onChange={(e) => setIcon(e.target.value)}>
              {ICON_OPTIONS.map((ic) => (
                <option key={ic} value={ic}>
                  {ic}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
            <span className="text-xs text-[#64748B]">Preview</span>
            <CategoryBadge name={name || 'Category Name'} color={color} icon={icon} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending || updateMutation.isPending}>
              {editing ? 'Save Changes' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Category"
        description={`Delete custom category "${deleteTarget?.name ?? ''}"? Categories linked to existing transactions cannot be removed.`}
        confirmLabel="Delete Category"
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
