import { useState } from 'react';
import {
  Bot,
  Check,
  ExternalLink,
  MessageSquarePlus,
  Star,
  User,
} from 'lucide-react';
import { ChatStatusBadge } from '../ui/Badge';
import { Button } from '../ui/Button';

export function ChatMessage({ message, existingRating = null, onSubmitFeedback }) {
  const isUser = message.role === 'user';
  const [hoveredStar, setHoveredStar] = useState(0);
  const [selectedStar, setSelectedStar] = useState(existingRating || 0);
  const [showCommentBox, setShowCommentBox] = useState(false);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackSaved, setFeedbackSaved] = useState(Boolean(existingRating));
  const [feedbackError, setFeedbackError] = useState('');

  const handleRate = async (ratingValue) => {
    setSelectedStar(ratingValue);
    setFeedbackError('');

    if (!onSubmitFeedback) return;
    try {
      setSubmitting(true);
      await onSubmitFeedback(message.id, ratingValue, comment || null);
      setFeedbackSaved(true);
    } catch (err) {
      setFeedbackError(err.message || 'Could not save rating.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveWithComment = async (e) => {
    e.preventDefault();
    if (!selectedStar) return;
    await handleRate(selectedStar);
    setShowCommentBox(false);
  };

  return (
    <div
      className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {!isUser && (
        <div className="h-8 w-8 rounded-xl bg-[#A78BFA]/15 border border-[#A78BFA]/30 flex items-center justify-center text-[#A78BFA] shrink-0 mt-0.5">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div
        className={`max-w-2xl rounded-2xl px-4 py-3.5 space-y-3 ${
          isUser
            ? 'bg-[#A78BFA]/15 border border-[#A78BFA]/30 text-slate-100 rounded-tr-xs'
            : 'bg-[#171B29] border border-white/[0.08] text-slate-200 rounded-tl-xs'
        }`}
      >
        {/* Header Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {isUser ? 'You' : 'REVA AI Assistant'}
          </span>
          {!isUser && message.status && <ChatStatusBadge status={message.status} />}
        </div>

        {/* Message Body */}
        <p className="text-sm leading-relaxed whitespace-pre-wrap">
          {message.content}
        </p>

        {/* Verified Sources */}
        {!isUser && Array.isArray(message.sources) && message.sources.length > 0 && (
          <div className="pt-2 border-t border-white/[0.06] space-y-1.5">
            <p className="text-[11px] font-medium text-[#75D6B0] uppercase tracking-wider">
              Approved Sources
            </p>
            <div className="flex flex-wrap gap-2">
              {message.sources.map((src, index) => (
                <a
                  key={`${src.url}-${index}`}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#090B12] border border-white/10 hover:border-[#7C9EFF]/50 text-xs text-[#7C9EFF] transition-colors"
                >
                  <span className="truncate max-w-[240px]">{src.title}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Inline Feedback Bar for Assistant Replies */}
        {!isUser && onSubmitFeedback && (
          <div className="pt-2 border-t border-white/[0.06] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-400 mr-1">
                  Rate answer:
                </span>
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= (hoveredStar || selectedStar);
                  return (
                    <button
                      key={star}
                      type="button"
                      disabled={submitting}
                      onMouseEnter={() => setHoveredStar(star)}
                      onMouseLeave={() => setHoveredStar(0)}
                      onClick={() => handleRate(star)}
                      className="p-0.5 rounded transition-transform hover:scale-110 cursor-pointer disabled:opacity-50"
                      aria-label={`Rate ${star} out of 5`}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          active
                            ? 'fill-[#A78BFA] text-[#A78BFA]'
                            : 'text-slate-500'
                        }`}
                      />
                    </button>
                  );
                })}
                {feedbackSaved && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#75D6B0] ml-1.5">
                    <Check className="h-3 w-3" /> Saved
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowCommentBox((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-[#7C9EFF] transition-colors cursor-pointer"
              >
                <MessageSquarePlus className="h-3 w-3" />
                {showCommentBox ? 'Hide note' : 'Add comment'}
              </button>
            </div>

            {showCommentBox && (
              <form onSubmit={handleSaveWithComment} className="flex gap-2">
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Optional feedback comment..."
                  className="flex-1 rounded-lg bg-[#090B12] border border-white/10 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#A78BFA]"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="secondary"
                  loading={submitting}
                  disabled={!selectedStar}
                >
                  Save
                </Button>
              </form>
            )}

            {feedbackError && (
              <p className="text-[11px] text-rose-400">{feedbackError}</p>
            )}
          </div>
        )}
      </div>

      {isUser && (
        <div className="h-8 w-8 rounded-xl bg-[#7C9EFF]/15 border border-[#7C9EFF]/30 flex items-center justify-center text-[#7C9EFF] shrink-0 mt-0.5">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}
