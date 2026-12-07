import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, MessageSquareHeart, Star } from 'lucide-react';
import { getChatHistory } from '../../services/chatService';
import { getMyFeedback, submitFeedback } from '../../services/feedbackService';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card';
import { Select, Textarea } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge, ChatStatusBadge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';

export function FeedbackPage() {
  const [assistantMessages, setAssistantMessages] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [selectedMessageId, setSelectedMessageId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadFeedbackData = async () => {
    try {
      setLoading(true);
      setError('');
      const [chats, feedback] = await Promise.all([
        getChatHistory(),
        getMyFeedback(),
      ]);

      const assistantMsgs = [];
      for (const chat of chats) {
        const msgs = chat.messages || [];
        msgs.forEach((msg, index) => {
          if (msg.role === 'assistant') {
            const prevUser = msgs[index - 1];
            assistantMsgs.push({
              ...msg,
              chatTitle: chat.title,
              userQuestion: prevUser?.role === 'user' ? prevUser.content : chat.title,
            });
          }
        });
      }

      setAssistantMessages(assistantMsgs);
      setFeedbackList(feedback);
      if (assistantMsgs.length > 0 && !selectedMessageId) {
        setSelectedMessageId(assistantMsgs[0].id);
      }
    } catch (err) {
      setError(err.message || 'Unable to load feedback data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedbackData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedMessage = useMemo(
    () => assistantMessages.find((m) => m.id === selectedMessageId) || null,
    [assistantMessages, selectedMessageId]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    try {
      setSubmitting(true);
      await submitFeedback(selectedMessageId, rating, comment);
      setComment('');
      setSuccessMsg('Thank you! Your rating has been recorded.');
      await loadFeedbackData();
    } catch (err) {
      setError(err.message || 'Failed to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">
          Student Feedback
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Rate AI Assistant responses (1 to 5 stars) to help the REVA team
          improve answer accuracy and coverage.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-[#75D6B0]/10 border border-[#75D6B0]/30 text-sm text-[#75D6B0] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Submit Feedback Form */}
        <Card className="lg:col-span-2 h-fit">
          <CardHeader>
            <CardTitle>Rate an Assistant Reply</CardTitle>
            <CardDescription>
              Select any response from your recent chats
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-48 rounded-xl bg-[#090B12]/60 animate-pulse" />
            ) : assistantMessages.length === 0 ? (
              <p className="text-xs text-slate-400">
                Ask at least one question in the AI Assistant first to submit
                feedback on a reply.
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <Select
                  id="feedback-message"
                  label="Select Assistant Response"
                  value={selectedMessageId}
                  onChange={(e) => setSelectedMessageId(e.target.value)}
                >
                  {assistantMessages.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.userQuestion.slice(0, 64)}
                      {m.userQuestion.length > 64 ? '...' : ''}
                    </option>
                  ))}
                </Select>

                {selectedMessage && (
                  <div className="p-3.5 rounded-xl bg-[#090B12] border border-white/[0.06] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-400">
                        Assistant Preview
                      </span>
                      <ChatStatusBadge status={selectedMessage.status} />
                    </div>
                    <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">
                      {selectedMessage.content}
                    </p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-slate-300">
                    Rating (1–5)
                  </span>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setRating(num)}
                        className={`flex items-center gap-1 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          rating === num
                            ? 'bg-[#A78BFA]/20 border-[#A78BFA] text-[#A78BFA]'
                            : 'bg-[#090B12] border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${
                            num <= rating
                              ? 'fill-[#A78BFA] text-[#A78BFA]'
                              : 'text-slate-500'
                          }`}
                        />
                        <span>{num}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <Textarea
                  id="feedback-comment"
                  label="Optional Comment"
                  rows={3}
                  placeholder="Share what was helpful or what information was missing..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={submitting}
                  className="w-full"
                >
                  Submit Feedback
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Past Feedback List */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Your Submitted Feedback</CardTitle>
            <CardDescription>
              Saved ratings linked to your assistant conversations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-24 rounded-xl bg-[#090B12]/60 animate-pulse"
                  />
                ))}
              </div>
            ) : feedbackList.length === 0 ? (
              <EmptyState
                icon={MessageSquareHeart}
                title="No feedback submitted yet"
                description="Use the form on the left or star buttons inside AI Chat to rate any response."
              />
            ) : (
              feedbackList.map((fb) => (
                <div
                  key={fb.id}
                  className="p-4 rounded-xl bg-[#090B12]/70 border border-white/[0.06] space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= fb.rating
                              ? 'fill-[#A78BFA] text-[#A78BFA]'
                              : 'text-slate-600'
                          }`}
                        />
                      ))}
                      <Badge tone="primary" className="ml-2">
                        {fb.rating}/5
                      </Badge>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      {new Date(fb.created_at).toLocaleString()}
                    </span>
                  </div>
                  {fb.question_preview && (
                    <p className="text-xs font-medium text-slate-300">
                      Query: {fb.question_preview}
                    </p>
                  )}
                  <p className="text-xs text-slate-400">
                    {fb.comment || 'No written comment provided.'}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
