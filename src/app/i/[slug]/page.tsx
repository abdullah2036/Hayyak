import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { ShowGuest } from '@/screens';
import { plain } from '@/server/page';
import { getUser } from '@/server/lib/session';
import { bySlug, publicState, registered, remembered, viewOf } from '@/server/services/guest';
import { weekdayDate } from '@/lib/dates';

type P = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const inv = await bySlug((await params).slug);
  // A private invitation shows nothing to someone who only has the short link.
  if (!inv || inv.audience !== 'public') return { title: 'دعوة', robots: { index: false } };
  const t = `دعوة: ${inv.title}`;
  return { title: t, description: weekdayDate(inv.startsAt), robots: { index: false }, openGraph: { title: t, description: weekdayDate(inv.startsAt) } };
}
export default async function Page({ params, searchParams }: P) {
  const { slug } = await params;
  const inv = await bySlug(slug);
  if (!inv || inv.audience !== 'public') notFound();
  // ?new=1 is "not me": someone else registers on the same phone.
  const another = (await searchParams).new === '1';
  const me = await getUser().catch(() => null);
  if (!another) {
    // Registered on this phone before, or signed in with the email they registered with: straight to their invitation.
    const mine = await remembered(slug);
    if (mine) redirect(`/i/${slug}/${mine.g.token}`);
    const g = me ? await registered(inv, me.user.email) : null;
    if (g) redirect(`/i/${slug}/${g.token}`);
  }
  // A signed-in guest finds the form filled in. Not the organisers looking at their own link: one tap would register them.
  const theirs = me?.orgsList.some((o) => o.id === inv.orgId);
  const who = me && !another && !theirs ? { name: me.user.certNameAr || me.user.name, email: me.user.email } : null;
  return <ShowGuest name="PublicInvite" inv={plain(await viewOf(inv))} state={await publicState(inv)} me={who} />;
}
