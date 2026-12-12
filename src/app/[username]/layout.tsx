import { notFound } from "next/navigation";
import { db } from "@/lib/db";

// loading.tsx-dən yuxarıda yoxlanılır: axın başlamazdan əvvəl olduğu üçün cavab real 404 qaytarır.
export default async function SellerLayout({ children, params }: { children: React.ReactNode; params: Promise<{ username: string }> }) {
  const profile = await db.profile.findUnique({
    where: { username: (await params).username.toLowerCase() },
    select: { user: { select: { blockedAt: true } } },
  });
  if (!profile || profile.user.blockedAt) notFound();
  return children;
}
