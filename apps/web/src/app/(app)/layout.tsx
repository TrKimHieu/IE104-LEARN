'use client';

import { useAuth } from '@/features/auth/auth-context';
import { ProtectedRoute } from '@/features/auth/protected-route';
import { AppShell } from '@/features/shell/app-shell';

import { PomodoroProvider } from '@/features/flashcards/pomodoro-session';
import { FloatingPomodoro } from '@/features/flashcards/floating-pomodoro';

/** `key` theo tài khoản để đổi người dùng thì đồng hồ dựng lại từ đầu. */
function Session({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <PomodoroProvider key={user.id} userId={user.id}>
      <AppShell>{children}</AppShell>
      <FloatingPomodoro />
    </PomodoroProvider>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <Session>{children}</Session>
    </ProtectedRoute>
  );
}
