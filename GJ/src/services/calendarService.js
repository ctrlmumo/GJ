/* Handles availability per day, multi-day itinerary ranges, and editing/deleting plans inside a specific day */

import { seedCalendarAvailability, seedItineraries } from '../data/seedData';
import { readStore, writeStore } from './storageAdapter';
import { httpClient } from './httpClient';

const USE_MOCK = import.meta.env.VITE_USE_MOCK_API !== 'false';
const AVAILABILITY_KEY = 'gj_calendar_availability_v1';
const ITINERARIES_KEY = 'gj_itineraries_v1';

const mockCalendarService = {
  async getAvailabilityMap() {
    return readStore(AVAILABILITY_KEY, seedCalendarAvailability);
  },

  async saveDayAvailability(dayKey, dayPatch) {
    const map = await this.getAvailabilityMap();
    const existing = map[dayKey] || {
      myStatus: 'free',
      myFreeFrom: '',
      myUntil: '',
      partnerStatus: 'partly_free',
      partnerWindow: '18:00 to 21:00',
      overlapLabel: 'Evening window available',
    };

    const nextDay = {
      ...existing,
      ...dayPatch,
      // Clear time window whenever status is not partly_free
      ...(dayPatch.myStatus && dayPatch.myStatus !== 'partly_free'
        ? { myFreeFrom: '', myUntil: '' }
        : {}),
    };

    const updated = { ...map, [dayKey]: nextDay };
    writeStore(AVAILABILITY_KEY, updated);
    return nextDay;
  },

  async listItineraries() {
    return readStore(ITINERARIES_KEY, seedItineraries);
  },

  async createItinerary({ title, startDate, endDate, accent = '#FF6B4A' }) {
    const list = await this.listItineraries();
    const safeStart = startDate <= endDate ? startDate : endDate;
    const safeEnd = endDate >= startDate ? endDate : startDate;
    const created = {
      id: `trip_${Date.now()}`,
      title: (title || '').trim() || 'Visit together',
      startDate: safeStart,
      endDate: safeEnd,
      accent,
      eventsByDay: {},
    };
    const updated = [...list, created];
    writeStore(ITINERARIES_KEY, updated);
    return created;
  },

  async upsertDayPlan(tripId, dayKey, plan) {
    const list = await this.listItineraries();
    const updated = list.map((trip) => {
      if (trip.id !== tripId) return trip;
      const dayPlans = trip.eventsByDay[dayKey] || [];
      const cleanPlan = {
        id: plan.id || `pln_${Date.now()}`,
        time: (plan.time || '12:00').trim(),
        title: (plan.title || '').trim() || 'Untitled plan',
      };
      const nextDayPlans = plan.id
        ? dayPlans.map((p) => (p.id === plan.id ? cleanPlan : p))
        : [...dayPlans, cleanPlan];

      return {
        ...trip,
        eventsByDay: {
          ...trip.eventsByDay,
          [dayKey]: nextDayPlans,
        },
      };
    });
    writeStore(ITINERARIES_KEY, updated);
    return updated.find((t) => t.id === tripId) || null;
  },

  async deleteDayPlan(tripId, dayKey, planId) {
    const list = await this.listItineraries();
    const updated = list.map((trip) => {
      if (trip.id !== tripId) return trip;
      const dayPlans = trip.eventsByDay[dayKey] || [];
      return {
        ...trip,
        eventsByDay: {
          ...trip.eventsByDay,
          [dayKey]: dayPlans.filter((p) => p.id !== planId),
        },
      };
    });
    writeStore(ITINERARIES_KEY, updated);
    return updated.find((t) => t.id === tripId) || null;
  },
};

const apiCalendarService = {
  getAvailabilityMap: () => httpClient.get('/api/calendar/availability/'),
  saveDayAvailability: (dayKey, dayPatch) =>
    httpClient.put(`/api/calendar/availability/${dayKey}/`, dayPatch),
  listItineraries: () => httpClient.get('/api/itineraries/'),
  createItinerary: (payload) => httpClient.post('/api/itineraries/', payload),
  upsertDayPlan: (tripId, dayKey, plan) =>
    plan.id
      ? httpClient.patch(`/api/itineraries/${tripId}/days/${dayKey}/plans/${plan.id}/`, plan)
      : httpClient.post(`/api/itineraries/${tripId}/days/${dayKey}/plans/`, plan),
  deleteDayPlan: (tripId, dayKey, planId) =>
    httpClient.delete(`/api/itineraries/${tripId}/days/${dayKey}/plans/${planId}/`),
};

export const calendarService = USE_MOCK ? mockCalendarService : apiCalendarService;