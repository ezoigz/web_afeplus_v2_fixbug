import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { prisma } from '@/lib/db/prisma';
import { AdminLayout } from '@/components/layouts/admin-layout';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  // ❌ ไม่ได้ login
  if (!session) {
    redirect('/admin/login');
  }

  // 🔐 ดึง user จริงจาก DB
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
  });

  // ❌ login แล้ว แต่ไม่ใช่ ADMIN (เช่น LINE user)
  if (!user || user.role !== 'ADMIN') {
    redirect('/'); // หรือหน้า user dashboard
  }

  return (
    <AdminLayout>
      {children}
    </AdminLayout>
  );
}
