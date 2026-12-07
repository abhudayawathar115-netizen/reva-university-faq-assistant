import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bot,
  History,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getCategories, getFAQs } from '../../services/faqService';
import { getChatHistory } from '../../services/chatService';
import { getMyFeedback } from '../../services/feedbackService';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

export function StudentDashboardPage() {
  const { profile } = useAuth();
  const [stats, setStats] = useState({
    approvedFaqs: 0,
    categories: 0,
    chats: 0,
    feedbackCount: 0,
  });
  const [categories, setCategories] = useState([]);
  const [recentChats, setRecentChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        setLoading(true);
        const [faqs, cats, chats, feedbacks] = await Promise.all([
          getFAQs(null),
          getCategories(),
          getChatHistory(),
          getMyFeedback(),
        ]);

        if (!active) return;
        setStats({
          approvedFaqs: faqs.length,
          categories: cats.length,
          chats: chats.length,
          feedbackCount: feedbacks.length,
        });
        setCategories(cats);
        setRecentChats(chats.slice(0, 3));
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load dashboard summary.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const firstName = profile?.full_name?.split(' ')[0] || 'Student';

  const statCards = [
    {
      label: 'Approved FAQs',
      value: stats.approvedFaqs,
      icon: BookOpen,
      accent: 'text-[#A78BFA] bg-[#A78BFA]/10 border-[#A78BFA]/20',
    },
    {
      label: 'Campus Categories',
      value: stats.categories,
      icon: Sparkles,
      accent: 'text-[#7C9EFF] bg-[#7C9EFF]/10 border-[#7C9EFF]/20',
    },
    {
      label: 'Saved Chats',
      value: stats.chats,
      icon: History,
      accent: 'text-[#75D6B0] bg-[#75D6B0]/10 border-[#75D6B0]/20',
    },
    {
      label: 'Feedback Submitted',
      value: stats.feedbackCount,
      icon: MessageSquareHeart,
      accent: 'text-[#A78BFA] bg-[#A78BFA]/10 border-[#A78BFA]/20',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <Card className="p-6 sm:p-7 bg-gradient-to-br from-[#171B29] via-[#171B29] to-[#1E1B3A] border-[#A78BFA]/25">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <Badge tone="primary">AI for Smart Campus</Badge>
              <Badge tone="success">
                <ShieldCheck className="h-3 w-3" />
                Grounded Answers
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-100">
              Welcome back, {firstName}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Ask the REVA AI Assistant for verified campus information or browse
              approved university FAQs across academics, hostels, scholarships,
              and smart campus services.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link to="/chat">
              <Button variant="primary" size="lg">
                <Bot className="h-4 w-4" />
                <span>Ask AI Assistant</span>
              </Button>
            </Link>
            <Link to="/faqs">
              <Button variant="secondary" size="lg">
                <BookOpen className="h-4 w-4" />
                <span>Browse FAQs</span>
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((item) => {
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
                  className={`h-10 w-10 rounded-xl border flex items-center justify-center ${item.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Main Content Two-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Categories Overview */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex items-center justify-between">
            <div>
              <CardTitle>FAQ Topic Categories</CardTitle>
              <CardDescription>
                Explore approved university guidance organized by department
              </CardDescription>
            </div>
            <Link
              to="/faqs"
              className="text-xs font-medium text-[#7C9EFF] hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-24 rounded-xl bg-[#090B12]/60 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to="/faqs"
                    state={{ categoryId: cat.id }}
                    className="p-4 rounded-xl bg-[#090B12]/60 border border-white/[0.06] hover:border-[#A78BFA]/40 transition-colors group"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-slate-100 group-hover:text-[#A78BFA] transition-colors">
                        {cat.name}
                      </h4>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-[#A78BFA]" />
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 line-clamp-2">
                      {cat.description}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Chat History */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Conversations</CardTitle>
              <CardDescription>Resume where you left off</CardDescription>
            </div>
            <Link
              to="/history"
              className="text-xs font-medium text-[#7C9EFF] hover:underline"
            >
              All chats
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-16 rounded-xl bg-[#090B12]/60 animate-pulse"
                  />
                ))}
              </div>
            ) : recentChats.length === 0 ? (
              <div className="text-center py-6 space-y-2">
                <p className="text-xs text-slate-400">
                  No conversations yet. Start your first AI query!
                </p>
                <Link to="/chat" className="inline-block">
                  <Button size="sm" variant="secondary">
                    Start Chat
                  </Button>
                </Link>
              </div>
            ) : (
              recentChats.map((chat) => (
                <Link
                  key={chat.id}
                  to={`/chat?chatId=${chat.id}`}
                  className="block p-3.5 rounded-xl bg-[#090B12]/60 border border-white/[0.06] hover:border-[#7C9EFF]/40 transition-colors"
                >
                  <p className="text-sm font-medium text-slate-100 truncate">
                    {chat.title}
                  </p>
                  <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
                    <span>{chat.messages?.length || 0} messages</span>
                    <span>
                      {new Date(chat.updated_at).toLocaleDateString()}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
