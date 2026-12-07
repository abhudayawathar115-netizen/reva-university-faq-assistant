import { useState } from 'react';
import { SendHorizontal, Sparkles } from 'lucide-react';
import { Button } from '../ui/Button';

const SAMPLE_PROMPTS = [
  'Where can I check the official semester academic calendar?',
  'How do students connect to Smart Campus Wi-Fi?',
  'What are the eligibility rules?',
];

export function ChatComposer({ onSend, disabled = false, showPrompts = true }) {
  const [question, setQuestion] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || disabled) return;
    setQuestion('');
    await onSend(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="space-y-3">
      {showPrompts && (
        <div className="flex flex-wrap gap-2">
          {SAMPLE_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={disabled}
              onClick={() => onSend(prompt)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#171B29] border border-white/[0.08] hover:border-[#A78BFA]/40 text-xs text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="h-3 w-3 text-[#A78BFA]" />
              <span className="truncate max-w-[260px] sm:max-w-none">{prompt}</span>
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-[#171B29] border border-white/[0.1] focus-within:border-[#A78BFA]/60 rounded-2xl p-2.5 flex items-end gap-2 transition-colors"
      >
        <textarea
          rows={1}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Ask a question about REVA admissions, exams, library, or campus services..."
          className="flex-1 bg-transparent px-2.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none resize-none max-h-36"
        />
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={!question.trim() || disabled}
          loading={disabled}
          className="shrink-0"
        >
          <span>Ask</span>
          <SendHorizontal className="h-4 w-4" />
        </Button>
      </form>
      <p className="text-[11px] text-slate-500 px-1">
        Answers are grounded only in approved university FAQs and documents. Press Enter to send.
      </p>
    </div>
  );
}
