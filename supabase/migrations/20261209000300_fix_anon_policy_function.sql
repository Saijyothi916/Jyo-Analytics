-- Public read policies (career paths, topics, quotes, AI tools, prompts,
-- resources) call public.is_admin(). Anonymous visitors need EXECUTE on it,
-- otherwise their reads fail instead of returning published content.
-- is_admin() returns false for anonymous callers (auth.uid() is null).
grant execute on function public.is_admin() to anon;
