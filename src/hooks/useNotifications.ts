import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';

export interface NotificationItem {
  id: string;
  type: string;
  payload: {
    title?: string;
    message?: string;
    assignmentId?: string;
    assignmentTitle?: string;
    maxAttempts?: number | null;
    dueDate?: string | null;
    studentName?: string | null;
    [key: string]: unknown;
  };
  is_read: boolean;
  created_at: string;
}

export type Notification = NotificationItem;

const CLEANUP_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const CLEANUP_KEY_PREFIX = 'notifications:cleanup:';
const LIST_LIMIT = 50;
const cleanedUsersFallback = new Set<string>();

function hasCleanedForUser(userId: string): boolean {
  if (cleanedUsersFallback.has(userId)) return true;
  try {
    return sessionStorage.getItem(`${CLEANUP_KEY_PREFIX}${userId}`) === '1';
  } catch {
    return false;
  }
}

function markCleanedForUser(userId: string): void {
  cleanedUsersFallback.add(userId);
  try {
    sessionStorage.setItem(`${CLEANUP_KEY_PREFIX}${userId}`, '1');
  } catch {
    // sessionStorage unavailable (e.g. restricted iframe/storage)
  }
}

export function resetNotificationCleanupCache(): void {
  cleanedUsersFallback.clear();
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(CLEANUP_KEY_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      sessionStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}

async function runCleanupOnce(userId: string): Promise<void> {
  if (hasCleanedForUser(userId)) return;
  markCleanedForUser(userId);
  try {
    const cutoffIso = new Date(Date.now() - CLEANUP_MAX_AGE_MS).toISOString();
    const { error: cleanupError } = await (supabase as any)
      .from('notifications')
      .delete()
      .eq('user_id', userId)
      .eq('is_read', true)
      .lt('created_at', cutoffIso);
    if (cleanupError) {
      console.error('[useNotifications] cleanup error:', cleanupError);
    }
  } catch (cleanupErr) {
    console.error('[useNotifications] cleanup error:', cleanupErr);
  }
}

export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const notificationsRef = useRef<NotificationItem[]>([]);
  const prevUserIdRef = useRef<string | undefined>(user?.id);
  const listRequestIdRef = useRef(0);
  const countRequestIdRef = useRef(0);

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  const fetchUnreadCount = useCallback(async () => {
    const userId = user?.id;
    if (!userId) {
      setUnreadCount(0);
      return;
    }
    const reqId = ++countRequestIdRef.current;
    try {
      await runCleanupOnce(userId);
      if (countRequestIdRef.current !== reqId) return;

      const countRes = await (supabase as any)
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_read', false);

      if (countRequestIdRef.current !== reqId) return;
      if (!countRes.error && typeof countRes.count === 'number') {
        setUnreadCount(countRes.count);
      } else if (countRes.error) {
        console.error('[useNotifications] fetchUnreadCount error:', countRes.error);
      }
    } catch (err) {
      if (countRequestIdRef.current !== reqId) return;
      console.error('[useNotifications] fetchUnreadCount error:', err);
    }
  }, [user?.id]);

  const fetchNotifications = useCallback(async () => {
    const userId = user?.id;
    if (!userId) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    const reqId = ++listRequestIdRef.current;
    setLoading(true);
    try {
      await runCleanupOnce(userId);
      if (listRequestIdRef.current !== reqId) return;

      const listRes = await (supabase as any)
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(LIST_LIMIT);

      if (listRequestIdRef.current !== reqId) return;
      if (listRes.error) throw listRes.error;
      const list = (listRes.data as NotificationItem[]) || [];
      notificationsRef.current = list;
      setNotifications(list);

      if (list.length >= LIST_LIMIT) {
        const countRes = await (supabase as any)
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('is_read', false);

        if (listRequestIdRef.current !== reqId) return;
        if (!countRes.error && typeof countRes.count === 'number') {
          setUnreadCount(countRes.count);
        } else {
          setUnreadCount(list.filter((n) => !n.is_read).length);
        }
      } else {
        setUnreadCount(list.filter((n) => !n.is_read).length);
      }
    } catch (err) {
      if (listRequestIdRef.current !== reqId) return;
      console.error('[useNotifications] fetchNotifications error:', err);
    } finally {
      if (listRequestIdRef.current === reqId) {
        setLoading(false);
      }
    }
  }, [user?.id]);

  useEffect(() => {
    if (prevUserIdRef.current !== user?.id) {
      prevUserIdRef.current = user?.id;
      listRequestIdRef.current += 1;
      countRequestIdRef.current += 1;
      notificationsRef.current = [];
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
    }
    if (!user?.id) return;
    void fetchUnreadCount();
  }, [user?.id, fetchUnreadCount]);

  const markAsRead = useCallback(async (id: string) => {
    const existing = notificationsRef.current.find((n) => n.id === id);
    const wasUnread = existing ? !existing.is_read : false;
    try {
      const { error } = await (supabase as any)
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id);

      if (error) throw error;
      if (existing) {
        const nextList = notificationsRef.current.map((n) =>
          n.id === id ? { ...n, is_read: true } : n
        );
        notificationsRef.current = nextList;
        setNotifications(nextList);
      }
      if (wasUnread) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('[useNotifications] markAsRead error:', err);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    if (!user?.id) return;
    try {
      const { error } = await (supabase as any)
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);

      if (error) throw error;
      const nextList = notificationsRef.current.map((n) =>
        n.is_read ? n : { ...n, is_read: true }
      );
      notificationsRef.current = nextList;
      setNotifications(nextList);
      setUnreadCount(0);
    } catch (err) {
      console.error('[useNotifications] markAllAsRead error:', err);
    }
  }, [user?.id]);

  return {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  };
}
