import { useState } from 'react';
import { ChevronDown, ExternalLink, MessageSquare } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Link } from 'react-router-dom';

export function FaqAccordion({ faqs, categoryMap }) {
  const [openId, setOpenId] = useState(faqs[0]?.id || null);

  return (
    <div className="space-y-3">
      {faqs.map((faq) => {
        const isOpen = openId === faq.id;
        const categoryName = categoryMap.get(faq.category_id) || 'General';

        return (
          <div
            key={faq.id}
            className="bg-[#171B29] border border-white/[0.08] rounded-xl overflow-hidden transition-colors hover:border-white/[0.14]"
          >
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : faq.id)}
              className="w-full px-5 py-4 flex items-start justify-between gap-4 text-left cursor-pointer"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="secondary">{categoryName}</Badge>
                  <Badge tone="success">Approved</Badge>
                </div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-100">
                  {faq.question}
                </h3>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-slate-400 shrink-0 mt-1 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-[#A78BFA]' : ''
                }`}
              />
            </button>

            {isOpen && (
              <div className="px-5 pb-5 pt-1 border-t border-white/[0.06] space-y-3">
                <p className="text-sm text-slate-300 leading-relaxed">
                  {faq.answer}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {faq.source_url ? (
                    <a
                      href={faq.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7C9EFF] hover:underline"
                    >
                      <span>Official Reference</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-500">
                      Approved campus knowledge base entry
                    </span>
                  )}

                  <Link
                    to="/chat"
                    state={{ prefillQuestion: faq.question }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A78BFA] hover:underline"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Ask follow-up in AI chat</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
