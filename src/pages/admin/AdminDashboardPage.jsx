import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  ShieldCheck,
  Star,
} from 'lucide-react';
import {
  getAdminFAQs,
  getCategories,
  getDocuments,
  updateFAQApproval,
} from '../../services/faqService';
import { getAllFeedback } from '../../services/feedbackService';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card';
import { ApprovalBadge, Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { EmptyState } from '../../components/ui/EmptyState';

export function AdminDashboardPage() {
  const [faqs, setFaqs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminOverview = async () => {
    try {
      setLoading(true);
      setError('');
      const [faqData, catData, docData, fbData] = await Promise.all([
        getAdminFAQs(),
        getCategories(),
        getDocuments(),
        getAllFeedback(),
      ]);
      setFaqs(faqData);
      setCategories(catData);
      setDocuments(docData);
      setFeedback(fbData);
    } catch (err) {
      setError(err.message || 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminOverview();
  }, []);

  const categoryMap = useMemo(() => {
    const map = new Map();
    for (const c of categories) map.set(c.id, c.name);
    return map;
  }, [categories]);

  const metrics = useMemo(() => {
    const approved = faqs.filter((f) => f.approval_status === 'approved').length;
    const pending = faqs.filter((f) => f.approval_status === 'pending').length;
    const approvedDocs = documents.filter(
      (d) => d.approval_status === 'approved'
    ).length;
    const avgRating =
      feedback.length > 0
        ? (
            feedback.reduce((sum, item) => sum + Number(item.rating || 0), 0) /
            feedback.length
          ).toFixed(1)
        : '—';

    return {
      totalFaqs: faqs.length,
      approved,
      pending,
      approvedDocs,
      avgRating,
    };
  }, [faqs, documents, feedback]);

  const pendingFaqs = useMemo(
    () => faqs.filter((f) => f.approval_status === 'pending'),
    [faqs]
  );

  const handleQuickDecision = async (faqId, status) => {
    try {
      await updateFAQApproval(faqId, status);
      setFaqs((prev) =>
        prev.map((item) =>
          item.id === faqId ? { ...item, approval_status: status } : item
        )
      );
    } catch (err) {
      setError(err.message || 'Failed to update approval status.');
    }
  };

  const feedbackColumns = [
    {
      key: 'rating',
      label: 'Rating',
      render: (row) => (
        <div className="inline-flex items-center gap-1 font-semibold text-[#A78BFA]">
          <Star className="h-3.5 w-3.5 fill-[#A78BFA]" />
          <span>{row.rating}/5</span>
        </div>
      ),
    },
    {
      key: 'comment',
      label: 'Comment',
      render: (row) => (
        <span className="text-xs text-slate-300">
          {row.comment || 'No written comment'}
        </span>
      ),
    },
    {
      key: 'created_at',
      label: 'Submitted',
      render: (row) => (
        <span className="text-xs text-slate-400">
          {new Date(row.created_at).toLocaleDateString()}
        </span>
      ),
    },
  ];

  const kpis = [
    {
      label: 'Total FAQ Records',
      value: metrics.totalFaqs,
      icon: FileText,
      tone: 'text-[#7C9EFF] bg-[#7C9EFF]/10 border-[#7C9EFF]/20',
    },
    {
      label: 'Approved & Live',
      value: metrics.approved,
      icon: CheckCircle2,
      tone: 'text-[#75D6B0] bg-[#75D6B0]/10 border-[#75D6B0]/20',
    },
    {
      label: 'Pending Approval',
      value: metrics.pending,
      icon: Clock,
      tone: 'text-amber-300 bg-amber-400/10 border-amber-400/20',
    },
    {
      label: 'Avg Student Rating',
      value: metrics.avgRating === '—' ? '—' : `${metrics.avgRating} / 5`,
      icon: Star,
      tone: 'text-[#A78BFA] bg-[#A78BFA]/10 border-[#A78BFA]/20',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-100">
              Admin Dashboard
            </h1>
            <Badge tone="primary">
              <ShieldCheck className="h-3 w-3" />
              Knowledge Governance
            </Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Monitor knowledge base approval status, reference documents, and
            student feedback quality.
          </p>
        </div>

        <Link to="/admin/faqs">
          <Button variant="primary" size="md">
            <span>Manage FAQs</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-400">
                    {item.label}
                  </p>
                  <p className="text-2xl font-bold text-slate-100 mt-1">
                    {loading ? '—' : item.value}
                  </p>
                </div>
                <div
                  className={`h-10 w-10 rounded-xl border flex items-center justify-center ${item.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending Queue */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex items-center justify-between">
            <div>
              <CardTitle>Pending FAQ Approval Queue</CardTitle>
              <CardDescription>
                Only approved FAQs are exposed to students and AI retrieval
              </CardDescription>
            </div>
            <Link
              to="/admin/faqs"
              className="text-xs font-medium text-[#7C9EFF] hover:underline"
            >
              Open full table
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="h-40 rounded-xl bg-[#090B12]/60 animate-pulse" />
            ) : pendingFaqs.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="All caught up"
                description="There are no pending FAQ entries awaiting review."
              />
            ) : (
              pendingFaqs.map((faq) => (
                <div
                  key={faq.id}
                  className="p-4 rounded-xl bg-[#090B12]/70 border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="secondary">
                        {categoryMap.get(faq.category_id) || 'General'}
                      </Badge>
                      <ApprovalBadge status={faq.approval_status} />
                    </div>
                    <h4 className="text-sm font-semibold text-slate-100">
                      {faq.question}
                    </h4>
                    <p className="text-xs text-slate-400 line-clamp-2">
                      {faq.answer}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => handleQuickDecision(faq.id, 'approved')}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleQuickDecision(faq.id, 'rejected')}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Reference Documents Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Knowledge Documents</CardTitle>
            <CardDescription>
              {metrics.approvedDocs} of {documents.length} approved for AI
              grounding
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="h-40 rounded-xl bg-[#090B12]/60 animate-pulse" />
            ) : (
              documents.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3.5 rounded-xl bg-[#090B12]/70 border border-white/[0.06] space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-100">
                      {doc.title}
                    </p>
                    <ApprovalBadge status={doc.approval_status} />
                  </div>
                  {doc.description && (
                    <p className="text-[11px] text-slate-400">
                      {doc.description}
                    </p>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Feedback Table */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-100">
          Recent Student Feedback
        </h2>
        <DataTable
          columns={feedbackColumns}
          data={feedback}
          emptyState={
            <EmptyState
              title="No student feedback yet"
              description="Ratings submitted by students on AI replies will appear here."
            />
          }
        />
      </div>
    </div>
  );
}
