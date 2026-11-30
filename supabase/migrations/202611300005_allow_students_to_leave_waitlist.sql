grant delete on public.waitlist to authenticated;

drop policy if exists waitlist_delete_self on public.waitlist;
create policy waitlist_delete_self on public.waitlist
for delete to authenticated
using (user_id = auth.uid() and public.is_roombond_authorized_password_session());
