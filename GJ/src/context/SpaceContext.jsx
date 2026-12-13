/* Centralizes state loading, updates, and actions across all views and modals so changes in one screen reflect immediately everywhere else */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  authService,
  bookmarkService,
  calendarService,
  countdownService,
  statusService,
} from '../services';

const SpaceContext = createContext(null);

export function SpaceProvider({ children }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [myStatus, setMyStatus] = useState(null);
  const [availabilityMap, setAvailabilityMap] = useState({});
  const [itineraries, setItineraries] = useState([]);
  const [countdowns, setCountdowns] = useState([]);
  const [folders, setFolders] = useState([]);

  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'calendar' | 'countdowns' | 'bookmark'
  const [calendarSubView, setCalendarSubView] = useState('month'); // 'month' | 'day'
  const [selectedDateKey, setSelectedDateKey] = useState('2026-12-04');
  const [activeFolderId, setActiveFolderId] = useState(null);

  const [toast, setToast] = useState('');

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(notify._timer);
    notify._timer = window.setTimeout(() => setToast(''), 2600);
  }, []);

  const hydrateSpaceData = useCallback(async () => {
    const [st, avail, trips, cds, flds] = await Promise.all([
      statusService.getMyStatus(),
      calendarService.getAvailabilityMap(),
      calendarService.listItineraries(),
      countdownService.listCountdowns(),
      bookmarkService.listFolders(),
    ]);
    setMyStatus(st);
    setAvailabilityMap(avail);
    setItineraries(trips);
    setCountdowns(cds);
    setFolders(flds);
    if (flds.length > 0) {
      setActiveFolderId((prev) => prev || flds[0].id);
    }
  }, []);

  const hydrateAll = useCallback(async () => {
    setLoading(true);
    try {
      const callbackSess = authService.handleAuthCallback
        ? await authService.handleAuthCallback().catch(() => null)
        : null;
      const sess = callbackSess || (await authService.getSession());
      setSession(sess);

      if (sess?.isAuthenticated && sess?.space) {
        await hydrateSpaceData();
      } else {
        setMyStatus(null);
        setAvailabilityMap({});
        setItineraries([]);
        setCountdowns([]);
        setFolders([]);
      }
    } finally {
      setLoading(false);
    }
  }, [hydrateSpaceData]);

  useEffect(() => {
    hydrateAll();
  }, [hydrateAll]);

  // Hydrate space data when user creates or joins a space during onboarding
  const spaceId = session?.space?.id || null;
  const isAuthenticated = Boolean(session?.isAuthenticated);
  useEffect(() => {
    if (!loading && isAuthenticated && spaceId) {
      hydrateSpaceData().catch(() => {});
    }
  }, [loading, isAuthenticated, spaceId, hydrateSpaceData]);

  // Poll for partner joining (every 6s) and live partner status/avatar updates (every 15s)
  const hasPartner = Boolean(session?.partner);
  useEffect(() => {
    if (!isAuthenticated || !spaceId) return undefined;
    const intervalMs = hasPartner ? 15000 : 6000;
    const timer = window.setInterval(async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const [next, latestMyStatus] = await Promise.all([
          authService.getSession(),
          statusService.getMyStatus(),
        ]);
        if (!next?.isAuthenticated) return;
        setMyStatus((current) => (
          current?.status === latestMyStatus?.status &&
          current?.note === latestMyStatus?.note &&
          current?.durationMode === latestMyStatus?.durationMode &&
          current?.customUntilTime === latestMyStatus?.customUntilTime
            ? current
            : latestMyStatus
        ));
        setSession((prev) => {
          if (!prev) return next;
          // Preserve onboardingStep if user is currently editing profile
          const onboardingStep = prev.onboardingStep === 'profile' ? 'profile' : next.onboardingStep;
          return { ...next, onboardingStep };
        });
        if (hasPartner) {
          const [nextAvailability, nextCountdowns] = await Promise.all([
            calendarService.getAvailabilityMap(),
            countdownService.listCountdowns(),
          ]);
          setAvailabilityMap(nextAvailability);
          setCountdowns(nextCountdowns);
        }
        if (!hasPartner && next?.partner) {
          await hydrateSpaceData();
        }
      } catch {
        // Ignore transient polling errors
      }
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isAuthenticated, spaceId, hasPartner, hydrateSpaceData]);

  const navigateTab = useCallback((tab) => {
    setActiveTab(tab);
    if (tab === 'calendar') {
      setCalendarSubView('month');
    }
  }, []);

  const openDaySchedule = useCallback((dateKey) => {
    if (dateKey) setSelectedDateKey(dateKey);
    setActiveTab('calendar');
    setCalendarSubView('day');
  }, []);

  const value = useMemo(
    () => ({
      loading,
      session,
      setSession,
      myStatus,
      setMyStatus,
      availabilityMap,
      setAvailabilityMap,
      itineraries,
      setItineraries,
      countdowns,
      setCountdowns,
      folders,
      setFolders,
      activeTab,
      setActiveTab,
      navigateTab,
      calendarSubView,
      setCalendarSubView,
      selectedDateKey,
      setSelectedDateKey,
      openDaySchedule,
      activeFolderId,
      setActiveFolderId,
      toast,
      notify,
      hydrateAll,
    }),
    [
      loading,
      session,
      myStatus,
      availabilityMap,
      itineraries,
      countdowns,
      folders,
      activeTab,
      navigateTab,
      calendarSubView,
      selectedDateKey,
      openDaySchedule,
      activeFolderId,
      toast,
      notify,
      hydrateAll,
    ]
  );

  return <SpaceContext.Provider value={value}>{children}</SpaceContext.Provider>;
}

export function useSpace() {
  const ctx = useContext(SpaceContext);
  if (!ctx) {
    throw new Error('useSpace must be used within a SpaceProvider');
  }
  return ctx;
}