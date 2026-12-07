import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { BookOpen, Search } from 'lucide-react';
import { getCategories, getFAQs } from '../../services/faqService';
import { CategoryFilter } from '../../components/faq/CategoryFilter';
import { FaqAccordion } from '../../components/faq/FaqAccordion';
import { EmptyState } from '../../components/ui/EmptyState';
import { Badge } from '../../components/ui/Badge';

export function FaqBrowsePage() {
  const location = useLocation();
  const initialCategory = location.state?.categoryId || null;

  const [categories, setCategories] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch((err) => setError(err.message || 'Unable to load categories.'));
  }, []);

  useEffect(() => {
    let active = true;
    async function loadFaqs() {
      try {
        setLoading(true);
        setError('');
        const data = await getFAQs(selectedCategoryId);
        if (active) setFaqs(data);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load FAQs.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFaqs();
    return () => {
      active = false;
    };
  }, [selectedCategoryId]);

  const categoryMap = useMemo(() => {
    const map = new Map();
    for (const c of categories) {
      map.set(c.id, c.name);
    }
    return map;
  }, [categories]);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
    );
  }, [faqs, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-100">
              Approved University FAQs
            </h1>
            <Badge tone="success">Verified Only</Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Browse campus guidance filtered by topic. Only approved records are
            shown to students.
          </p>
        </div>
      </div>

      {/* Search & Category Controls */}
      <div className="bg-[#171B29] border border-white/[0.08] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search approved questions or keywords (e.g., library, calendar, hostel)..."
            className="w-full rounded-xl bg-[#090B12] border border-white/10 pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#A78BFA]/60 focus:border-[#A78BFA]"
          />
        </div>

        <CategoryFilter
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onSelect={setSelectedCategoryId}
        />
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 rounded-xl bg-[#171B29] border border-white/[0.06] animate-pulse"
            />
          ))}
        </div>
      ) : filteredFaqs.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No matching approved FAQs"
          description="Try clearing your search filter or switching to another university category."
        />
      ) : (
        <FaqAccordion faqs={filteredFaqs} categoryMap={categoryMap} />
      )}
    </div>
  );
}
