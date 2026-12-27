export interface CategoryConfig {
  key: string;
  label: string;
  color: string;
  // SVG path data for the category symbol, rendered centered inside the marker.
  svg: string;
}

/**
 * Category -> visual config. Keys are matched case-insensitively against the
 * category name returned by the backend. Unknown categories fall back to 'other'.
 * Colors are drawn from the existing Campus Navigator design system
 * (blue-600 / cyan-500 / brand accents) so markers blend with the premium look.
 */
export const CATEGORY_CONFIG: Record<string, CategoryConfig> = {
  building: {
    key: 'building',
    label: 'Building',
    color: '#2563eb',
    svg: 'M3 3v14h14V3H3z',
  },
  department: {
    key: 'department',
    label: 'Department',
    color: '#2563eb',
    svg: 'M3 3v14h14V3H3z',
  },
  laboratory: {
    key: 'laboratory',
    label: 'Laboratory',
    color: '#f59e0b',
    svg: 'M12 6a2 2 0 0 1 2 2v4h-4V8a2 2 0 0 1 2-2z',
  },
  library: {
    key: 'library',
    label: 'Library',
    color: '#10b981',
    svg: 'M3 3v16h2V3zM9 3v16h2V3z',
  },
  hostel: {
    key: 'hostel',
    label: 'Hostel',
    color: '#ec4899',
    svg: 'M12 4a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4 4 4 0 0 1-4-4V8a4 4 0 0 1 4-4zM4 20h16v2H4z',
  },
  canteen: {
    key: 'canteen',
    label: 'Canteen',
    color: '#ef4444',
    svg: 'M19 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M5 21h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2z',
  },
  sports: {
    key: 'sports',
    label: 'Sports Facility',
    color: '#f97316',
    svg: 'M13 3C9 3 5 7 5 11c0 4 8 12 8 12s8-8 8-12c0-4-4-8-8-8zM12 14l-3-3M12 14l3-3',
  },
  auditorium: {
    key: 'auditorium',
    label: 'Auditorium',
    color: '#a855f7',
    svg: 'M2 5v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V5z',
  },
  parking: {
    key: 'parking',
    label: 'Parking',
    color: '#64748b',
    svg: 'M3 3h18v18H3zM9 9h6v6H9z',
  },
  medical: {
    key: 'medical',
    label: 'Medical Facility',
    color: '#14b8a6',
    svg: 'M12 5a3 3 0 0 1 3 3v6h6a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3v-6H9a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3zM12 9v3M15 12h-3',
  },
  other: {
    key: 'other',
    label: 'Other',
    color: '#94a3b8',
    svg: 'M21.21 14.94 19 17.13l-4.88-4.88a3 3 0 0 0-4.24 0l-2.12 2.12-3-3a1 1 0 0 0-1.42 0l-2.12 2.12a1 1 0 0 0 0 1.42l6.06 6.06a1 1 0 0 0 1.42 0l2.12-2.12a3 3 0 0 0 0-4.24l4.88-4.88 2.12 2.12a1 1 0 0 0 1.42 0l2.12-2.12a1 1 0 0 0 0-1.42z',
  },
};

/** Resolve a backend category name to a config, case-insensitively. */
export function getCategoryConfig(category: string | null | undefined): CategoryConfig {
  const key = (category || 'other').toLowerCase();
  return CATEGORY_CONFIG[key] || CATEGORY_CONFIG.other;
}
