
-- REVA University FAQ Assistant
-- Initial Supabase Database Migration

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. PROFILES
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'student'
        CHECK (role IN ('student', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. CATEGORIES
CREATE TABLE public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. FAQS
CREATE TABLE public.faqs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    category_id UUID NOT NULL
        REFERENCES public.categories(id) ON DELETE RESTRICT,
    source_url TEXT,
    approval_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (approval_status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. DOCUMENTS
CREATE TABLE public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    file_url TEXT NOT NULL,
    description TEXT,
    approval_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (approval_status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. CHATS
CREATE TABLE public.chats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL
        REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. MESSAGES
CREATE TABLE public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chat_id UUID NOT NULL
        REFERENCES public.chats(id) ON DELETE CASCADE,
    role TEXT NOT NULL
        CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    sources JSONB,
    status TEXT
        CHECK (status IN ('supported', 'not_found', 'needs_clarification')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT messages_status_by_role CHECK (
        (role = 'user' AND status IS NULL)
        OR
        (role = 'assistant' AND status IS NOT NULL)
    )
);

-- 7. FEEDBACK
CREATE TABLE public.feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL
        REFERENCES public.messages(id) ON DELETE CASCADE,
    user_id UUID NOT NULL
        REFERENCES public.profiles(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL
        CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- INDEXES
CREATE INDEX idx_faqs_category_id
ON public.faqs(category_id);

CREATE INDEX idx_faqs_approval_status
ON public.faqs(approval_status);

CREATE INDEX idx_faqs_approved_category
ON public.faqs(category_id)
WHERE approval_status = 'approved';

CREATE INDEX idx_documents_approval_status
ON public.documents(approval_status);

CREATE INDEX idx_chats_user_id_updated_at
ON public.chats(user_id, updated_at DESC);

CREATE INDEX idx_messages_chat_id_created_at
ON public.messages(chat_id, created_at ASC);

CREATE INDEX idx_feedback_message_id
ON public.feedback(message_id);

CREATE INDEX idx_feedback_user_id
ON public.feedback(user_id);

CREATE UNIQUE INDEX idx_feedback_unique_user_message
ON public.feedback(message_id, user_id);

-- AUTOMATIC UPDATED_AT TRIGGER
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER update_faqs_updated_at
BEFORE UPDATE ON public.faqs
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_chats_updated_at
BEFORE UPDATE ON public.chats
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- AUTOMATIC PROFILE CREATION AFTER SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')
    );
    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- SECURITY HELPER FUNCTIONS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = (SELECT auth.uid())
        AND role = 'admin'
    );
$$;

CREATE OR REPLACE FUNCTION public.current_profile_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT role
    FROM public.profiles
    WHERE id = (SELECT auth.uid());
$$;

GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_profile_role() TO authenticated;

-- ENABLE ROW LEVEL SECURITY
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
CREATE POLICY "Read own or admin profiles"
ON public.profiles FOR SELECT TO authenticated
USING (id = (SELECT auth.uid()) OR public.is_admin());

CREATE POLICY "Update own profile without changing role"
ON public.profiles FOR UPDATE TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (
    id = (SELECT auth.uid())
    AND role = public.current_profile_role()
);

-- CATEGORIES POLICIES
CREATE POLICY "Authenticated users read categories"
ON public.categories FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Admins manage categories"
ON public.categories FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- FAQ POLICIES
CREATE POLICY "Read approved FAQs or admin access"
ON public.faqs FOR SELECT TO authenticated
USING (
    approval_status = 'approved'
    OR public.is_admin()
);

CREATE POLICY "Admins manage FAQs"
ON public.faqs FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- DOCUMENT POLICIES
CREATE POLICY "Read approved documents or admin access"
ON public.documents FOR SELECT TO authenticated
USING (
    approval_status = 'approved'
    OR public.is_admin()
);

CREATE POLICY "Admins manage documents"
ON public.documents FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- CHAT POLICIES
CREATE POLICY "Users manage own chats"
ON public.chats FOR ALL TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

-- MESSAGE POLICIES
CREATE POLICY "Read messages in own chats"
ON public.messages FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.chats
        WHERE chats.id = messages.chat_id
        AND chats.user_id = (SELECT auth.uid())
    )
);

CREATE POLICY "Users insert own questions"
ON public.messages FOR INSERT TO authenticated
WITH CHECK (
    role = 'user'
    AND EXISTS (
        SELECT 1 FROM public.chats
        WHERE chats.id = messages.chat_id
        AND chats.user_id = (SELECT auth.uid())
    )
);

-- FEEDBACK POLICIES
CREATE POLICY "Read own or admin feedback"
ON public.feedback FOR SELECT TO authenticated
USING (
    user_id = (SELECT auth.uid())
    OR public.is_admin()
);

CREATE POLICY "Submit feedback on own assistant messages"
ON public.feedback FOR INSERT TO authenticated
WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM public.messages m
        JOIN public.chats c ON c.id = m.chat_id
        WHERE m.id = feedback.message_id
        AND m.role = 'assistant'
        AND c.user_id = (SELECT auth.uid())
    )
);

-- TABLE PERMISSIONS
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.faqs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.documents TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chats TO authenticated;
GRANT SELECT, INSERT ON public.messages TO authenticated;
GRANT SELECT, INSERT ON public.feedback TO authenticated;
