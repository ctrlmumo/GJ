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

  const hydrateAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sess, st, avail, trips, cds, flds] = await Promise.all([
        authService.getSession(),
        statusService.getMyStatus(),
        calendarService.getAvailabilityMap(),
        calendarService.listItineraries(),
        countdownService.listCountdowns(),
        bookmarkService.listFolders(),
      ]);
      setSession(sess);
      setMyStatus(st);
      setAvailabilityMap(avail);
      setItineraries(trips);
      setCountdowns(cds);
      setFolders(flds);
      if (flds.length > 0) {
        setActiveFolderId((prev) => prev || flds[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateAll();
  }, [hydrateAll]);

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