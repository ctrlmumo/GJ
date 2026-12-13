/* This file seeds realistic G&J data across auth/space pairing, 
profile and 421 × 421 status avatar keys (free, busy etc), 
status state with custom expiration support, multi-day calendar itineraries, 
countdowns (with a pinned hero countdown and row items), and Bookmark folders/ideas */

export const AVATAR_STYLES = [
  { id: 'classic_smile', label: 'Classic', accent: '#0A0A0A' },
  { id: 'warm_editorial', label: 'Editorial', accent: '#FF6B4A' },
  { id: 'soft_studio', label: 'Studio', accent: '#F5A623' },
];

export const STATUS_OPTIONS = [
  { id: 'free', label: 'Free', emoji: '🙂' },
  { id: 'busy', label: 'Busy', emoji: '😐' },
  { id: 'in_a_meeting', label: 'In a meeting', emoji: '🗓️' },
  { id: 'asleep', label: 'Asleep', emoji: '🌙' },
  { id: 'needs_a_call_now', label: 'Needs a call now', emoji: '📞' },
];

export const AVATAR_SPEC = {
  width: 421,
  height: 421,
  mimeType: 'image/png',
};

export const seedSession = {
  isAuthenticated: true,
  onboardingStep: 'app', // 'login' | 'signup' | 'space' | 'profile' | 'app'
  user: {
    id: 'usr_g',
    name: 'G',
    email: 'g@example.com',
    timezone: 'Africa/Nairobi',
    avatarStyle: 'classic_smile',
    // Map of statusId -> data URL / uploaded 421x421 PNG
    customStatusAvatars: {
      classic_smile: {},
      warm_editorial: {},
      soft_studio: {},
    },
  },
  partner: {
    id: 'usr_j',
    name: 'J',
    timezone: 'Europe/Oslo',
    avatarStyle: 'warm_editorial',
    status: 'free',
    note: 'Wrapping up afternoon notes',
    activeUntil: null, // null = until changed, or ISO string for custom time
    updatedAt: '2026-12-04T20:15:00Z',
  },
  space: {
    id: 'spc_gj_01',
    code: 'GJ-8429',
    createdAt: '2026-10-01T10:00:00Z',
    memberCount: 2,
  },
};

export const seedMyStatus = {
  status: 'free',
  note: 'Open for a call later',
  durationMode: 'indefinite', // 'indefinite' | 'custom_time'
  customUntilTime: '23:30', // HH:MM when durationMode === 'custom_time'
  updatedAt: '2026-12-04T20:00:00Z',
};

// Day keys use YYYY-MM-DD
export const seedCalendarAvailability = {
  '2026-12-04': {
    myStatus: 'partly_free',
    myFreeFrom: '18:00',
    myUntil: '22:30',
    partnerStatus: 'partly_free',
    partnerWindow: '19:00 to 22:30 EAT',
    overlapLabel: '19:00 – 22:30 EAT',
  },
  '2026-12-05': {
    myStatus: 'free',
    myFreeFrom: '',
    myUntil: '',
    partnerStatus: 'free',
    partnerWindow: 'All day overlap',
    overlapLabel: 'Flexible most of the day',
  },
  '2026-12-06': {
    myStatus: 'busy',
    myFreeFrom: '',
    myUntil: '',
    partnerStatus: 'partly_free',
    partnerWindow: '17:00 to 20:00 EAT',
    overlapLabel: 'Limited overlap',
  },
};

export const seedItineraries = [
  {
    id: 'trip_dec_2026',
    title: 'December Visit & Birthday',
    startDate: '2026-12-14',
    endDate: '2026-12-21',
    accent: '#FF6B4A',
    eventsByDay: {
      '2026-12-14': [
        { id: 'pln_101', time: '16:30', title: 'Arrival & settling in' },
        { id: 'pln_102', time: '19:30', title: 'Welcome dinner together' },
      ],
      '2026-12-20': [
        { id: 'pln_103', time: '11:00', title: 'Morning coffee & slow start' },
        { id: 'pln_104', time: '20:00', title: 'Birthday dinner celebration' },
      ],
    },
  },
];

export const seedCountdowns = [
  {
    id: 'cd_meeting_again',
    title: 'Meeting again',
    targetDate: '2026-12-14T16:00:00+03:00',
    category: 'Meeting',
    scope: 'Shared',
    pinned: true,
    repeatYearly: false,
  },
  {
    id: 'cd_birthday',
    title: 'Birthday',
    targetDate: '2026-12-20T00:00:00+03:00',
    category: 'Milestone',
    scope: 'Shared',
    pinned: false,
    repeatYearly: true,
  },
  {
    id: 'cd_anniversary',
    title: 'Anniversary',
    targetDate: '2027-03-25T00:00:00+03:00',
    category: 'Anniversary',
    scope: 'Shared',
    pinned: false,
    repeatYearly: true,
  },
  {
    id: 'cd_personal_goal',
    title: 'Personal milestone',
    targetDate: '2027-02-07T09:00:00+03:00',
    category: 'Milestone',
    scope: 'Personal',
    isPrivate: true,
    isRevealed: false,
    createdBy: 'usr_g',
    canEdit: true,
    pinned: false,
    repeatYearly: false,
  },
];

export const seedBookmarkFolders = [
  {
    id: 'fld_things_to_do',
    name: 'Things to do',
    icon: 'Sparkles',
    isPrivate: false,
    items: [
      {
        id: 'itm_1',
        title: 'Sunset walk & photography spot',
        domain: 'maps.example.com',
        note: 'Golden hour light on the ridge',
        addedBy: 'J',
        status: 'Planned',
        plannedDate: '2026-12-16',
        isIn: true,
      },
      {
        id: 'itm_2',
        title: 'Late-night movie marathon list',
        domain: 'letterboxd.com',
        note: 'Pick two cozy films for a quiet night in',
        addedBy: 'You',
        status: 'Idea',
        plannedDate: '',
        isIn: true,
      },
    ],
  },
  {
    id: 'fld_places_to_go',
    name: 'Places to go',
    icon: 'MapPin',
    isPrivate: false,
    items: [
      {
        id: 'itm_3',
        title: 'Garden cafe courtyard',
        domain: '',
        note: 'Quiet brunch table outdoors',
        addedBy: 'You',
        status: 'Idea',
        plannedDate: '',
        isIn: false,
      },
    ],
  },
  {
    id: 'fld_food_to_try',
    name: 'Food to try',
    icon: 'Utensils',
    isPrivate: false,
    items: [],
  },
  {
    id: 'fld_surprises',
    name: 'Surprises',
    icon: 'Gift',
    isPrivate: true,
    createdBy: 'usr_g',
    items: [
      {
        id: 'itm_4',
        title: 'December 20th dessert reservation',
        domain: '',
        note: 'Keep hidden until evening',
        addedBy: 'You',
        status: 'Planned',
        plannedDate: '2026-12-20',
        isIn: true,
      },
    ],
  },
];