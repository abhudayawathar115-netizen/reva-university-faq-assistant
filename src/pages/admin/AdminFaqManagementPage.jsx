import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  FileCheck2,
  Pencil,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  createFAQ,
  deleteFAQ,
  getAdminFAQs,
  getCategories,
  updateFAQ,
  updateFAQApproval,
} from '../../services/faqService';
import { ApprovalBadge, Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

const EMPTY_FORM = {
  question: '',
  answer: '',
  category_id: '',
  source_url: '',
  approval_status: 'pending',
};

export function AdminFaqManagementPage() {
  const [faqs, setFaqs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadAll = async () => {
    try {
      setLoading(true);
      setError('');
      const [faqData, catData] = await Promise.all([
        getAdminFAQs(),
        getCategories(),
      ]);
      setFaqs(faqData);
      setCategories(catData);
    } catch (err) {
      setError(err.message || 'Unable to load FAQ records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const categoryMap = useMemo(() => {
    const map = new Map();
    for (const c of categories) map.set(c.id, c.name);
    return map;
  }, [categories]);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return faqs.filter((item) => {
      if (statusFilter && item.approval_status !== statusFilter) return false;
      if (categoryFilter && item.category_id !== categoryFilter) return false;
      if (
        q &&
        !item.question.toLowerCase().includes(q) &&
        !item.answer.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [faqs, statusFilter, categoryFilter, searchQuery]);

  const openCreateModal = () => {
    setEditingFaq(null);
    setFormState({
      ...EMPTY_FORM,
      category_id: categories[0]?.id || '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (faq) => {
    setEditingFaq(faq);
    setFormState({
      question: faq.question || '',
      answer: faq.answer || '',
      category_id: faq.category_id || categories[0]?.id || '',
      source_url: faq.source_url || '',
      approval_status: faq.approval_status || 'pending',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSaveFaq = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      setSaving(true);
      if (editingFaq) {
        const updated = await updateFAQ(editingFaq.id, formState);
        setFaqs((prev) =>
          prev.map((item) => (item.id === editingFaq.id ? updated : item))
        );
      } else {
        const created = await createFAQ(formState);
        setFaqs((prev) => [created, ...prev]);
      }
      setIsModalOpen(false);
    } catch (err) {
      setFormError(err.message || 'Failed to save FAQ record.');
    } finally {
      setSaving(false);
    }
  };

  const handleApprovalChange = async (id, nextStatus) => {
    try {
      const updated = await updateFAQApproval(id, nextStatus);
      setFaqs((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } catch (err) {
      setError(err.message || 'Failed to update approval status.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteFAQ(id);
      setFaqs((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete FAQ.');
    }
  };

  const columns = [
    {
      key: 'question',
      label: 'FAQ Entry',
      render: (row) => (
        <div className="space-y-1 max-w-md">
          <p className="font-semibold text-slate-100">{row.question}</p>
          <p className="text-xs text-slate-400 line-clamp-2">{row.answer}</p>
          {row.source_url && (
            <a
              href={row.source_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-[#7C9EFF] hover:underline"
            >
              <span>Source URL</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      ),
    },
    {
      key: 'category_id',
      label: 'Category',
      render: (row) => (
        <Badge tone="secondary">
          {categoryMap.get(row.category_id) || 'Unknown'}
        </Badge>
      ),
    },
    {
      key: 'approval_status',
      label: 'Status',
      render: (row) => <ApprovalBadge status={row.approval_status} />,
    },
    {
      key: 'updated_at',
      label: 'Updated',
      render: (row) => (
        <span className="text-xs text-slate-400 whitespace-nowrap">
          {new Date(row.updated_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          {row.approval_status !== 'approved' && (
            <button
              type="button"
              onClick={() => handleApprovalChange(row.id, 'approved')}
              title="Approve FAQ"
              className="p-1.5 rounded-lg text-[#75D6B0] hover:bg-[#75D6B0]/15 transition-colors cursor-pointer"
            >
              <Check className="h-4 w-4" />
            </button>
          )}
          {row.approval_status !== 'rejected' && (
            <button
              type="button"
              onClick={() => handleApprovalChange(row.id, 'rejected')}
              title="Reject FAQ"
              className="p-1.5 rounded-lg text-amber-300 hover:bg-amber-400/15 transition-colors cursor-pointer"
            >
              <XCircle className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => openEditModal(row)}
            title="Edit FAQ"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row.id)}
            title="Delete FAQ"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">FAQ Management</h1>
          <p className="text-sm text-slate-400 mt-1">
            Create, edit, approve, or reject university FAQs. Only approved
            entries are served to students and Gemini grounding.
          </p>
        </div>
        <Button variant="primary" size="md" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          <span>Add New FAQ</span>
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-[#171B29] border border-white/[0.08] rounded-2xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search question or answer text..."
            className="w-full rounded-lg bg-[#090B12] border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#A78BFA]"
          />
        </div>

        <Select
          aria-label="Filter by approval status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending Review</option>
          <option value="rejected">Rejected</option>
        </Select>

        <Select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </Select>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="h-64 rounded-xl bg-[#171B29] animate-pulse" />
      ) : (
        <DataTable
          columns={columns}
          data={filteredFaqs}
          emptyState={
            <EmptyState
              icon={FileCheck2}
              title="No FAQ records match your filters"
              description="Adjust your search or status filter, or create a new FAQ entry."
              action={
                <Button variant="secondary" size="sm" onClick={openCreateModal}>
                  Create FAQ
                </Button>
              }
            />
          }
        />
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingFaq ? 'Edit FAQ Entry' : 'Add New FAQ Entry'}
        subtitle="Changes are persisted via Supabase and governed by PostgreSQL RLS."
        footer={
          <>
            <Button
              variant="ghost"
              size="md"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="faq-editor-form"
              variant="primary"
              size="md"
              loading={saving}
            >
              {editingFaq ? 'Save Changes' : 'Create FAQ'}
            </Button>
          </>
        }
      >
        <form id="faq-editor-form" onSubmit={handleSaveFaq} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {formError}
            </div>
          )}

          <Input
            id="faq-question"
            label="Student Question"
            required
            placeholder="e.g., Where can students check the semester academic calendar?"
            value={formState.question}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, question: e.target.value }))
            }
          />

          <Textarea
            id="faq-answer"
            label="Verified Answer"
            required
            rows={4}
            placeholder="Enter verified university policy details..."
            value={formState.answer}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, answer: e.target.value }))
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              id="faq-category"
              label="Category"
              required
              value={formState.category_id}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, category_id: e.target.value }))
              }
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>

            <Select
              id="faq-status"
              label="Approval Status"
              value={formState.approval_status}
              onChange={(e) =>
                setFormState((prev) => ({
                  ...prev,
                  approval_status: e.target.value,
                }))
              }
            >
              <option value="pending">Pending Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </Select>
          </div>

          <Input
            id="faq-source-url"
            label="Official Source URL (optional)"
            type="url"
            placeholder="https://www.reva.edu.in/..."
            value={formState.source_url}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, source_url: e.target.value }))
            }
          />
        </form>
      </Modal>
    </div>
  );
}
