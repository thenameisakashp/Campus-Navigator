# Phase 6 Analysis - Campus Navigator

## Existing Project Structure

### Backend (Flask + SQLAlchemy + SQLite)
- **Port**: 5000
- **App factory**: `backend/app/__init__.py`
- **Config**: `backend/config.py`
- **Models** (`backend/app/models/`):
  - `User` - id, username, email, password_hash, full_name, role_id, is_active, created_at, last_login
  - `Role` - id, name (Student, Admin, Faculty), description, users relationship
  - `Token` - id, user_id, token, type, expires_at, revoked, created_at
  - `Campus` - id, name, short_name, address, latitude, longitude, default_zoom, is_active, created_at
  - `LocationCategory` - id, name, icon_class, locations relationship
  - `Location` - id, campus_id, name, description, category_id, latitude, longitude, address, opening_hours, image_url, verified, verification_source, published, created_at
  - `Facility` - id, name, location_id
  - `Event`, `EventCategory`, `EventRegistration`, `GallerySubmission`, `GalleryLike`, `GalleryComment`, `Notification`, `Favorite`
- **Routes** (`backend/app/routes/`):
  - `auth.py` - register, login
  - `admin.py` - dashboard-stats, list-events, create-event, update-event, delete-event, cancel-event, moderate-gallery
  - `events.py` - get-events, get-event, create-event, update-event, delete-event, register-event, cancel-registration
  - `locations.py` - get-locations, get-location, get-categories, get-campuses
  - `users.py` - (need to check)
  - `gallery.py` - (need to check)
  - `notifications.py` - (need to check)
  - `navigation.py` - (need to check)
- **Tests**: `tests/test_auth.py` (4/4 passed)
- **Seed**: `backend/seed.py` - creates admin/student1/faculty1, GECH campus, 8 locations, 5 events

### Frontend (React + Vite + Tailwind v4)
- **Port**: 5173
- **Entry**: `frontend/src/main.tsx`
- **Layouts**: `PublicLayout`, `AuthLayout`
- **Pages**:
  - Public: HomePage, ExplorePage, EventsPage, GalleryPage
  - Auth: LoginPage, RegisterPage
  - Dashboard: StudentDashboard, AdminDashboard
- **Components**: Map components (CampusMap, AnimatedMarker, SearchFilters, GeolocationControl, LocationDetailsPanel, NavigationPanel), common (Button, GlassCard, Footer), auth (Login, Register)
- **Router**: react-router-dom with ProtectedRoute
- **State**: react-query (QueryClientProvider)

### Authentication (already partially implemented)
- Register: accepts `{name, email, password, role}` → creates User with Student role
- Login: accepts `{username or email, password}` → returns JWT tokens + user dict
- User.to_dict() returns: id, username, name (full_name), email, role (lowercased), is_active, created_at
- ProtectedRoute checks `allowedRoles.includes(user.role)`

### Database (SQLite)
- Tables: users, roles, tokens, campuses, location_categories, locations, facilities, events, event_categories, event_registrations, gallery_submissions, gallery_likes, gallery_comments, notifications, favorites, user_activities, searches, announcements
- 5 users, 3 roles, 1 campus, 8 locations, 6 categories

## Phase 6 Implementation Plan

### 1. Authentication Enhancements
- [x] Login already works (fixed identifier to accept email or username)
- [ ] Add refresh token route `/api/auth/refresh`
- [ ] Add logout route `/api/auth/logout`
- [ ] Add password reset functionality
- [ ] Add email verification support

### 2. RBAC Enhancement
- [x] Three roles exist: Student, Admin (Capitalized), Faculty
- [ ] Add Super Administrator role
- [ ] Backend permission enforcement (not just frontend)
- [ ] Prevent privilege escalation

### 3. Campus Management
- [x] One campus exists: GECH Hassan (lat 13.01037, lng 76.12081)
- [ ] Add API endpoints for campus CRUD
- [ ] Support multiple campuses without breaking existing GECH
- [ ] Campus listing with search/filter

### 4. Building & Location Management
- [x] 8 locations already seeded
- [x] 6 location categories
- [ ] Add Facility model and management
- [ ] Location verification workflow
- [ ] Map preview for verified locations
- [ ] Rooftop coordinates for individual buildings

### 5. Administrative Dashboard
- [x] Basic AdminDashboard exists (stats, locations, events, gallery, notifications, user management link)
- [ ] Expand with full statistics
- [ ] User management interface
- [ ] Campus management interface
- [ ] Building management interface
- [ ] Location verification requests
- [ ] Analytics visualizations
- [ ] Audit log viewing

### 6. User Management
- [x] 5 users exist
- [ ] API endpoints: GET /api/users, GET /api/users/{id}, PUT /api/users/{id}, PATCH /api/users/{id}/status
- [ ] Search users, filter by role, filter by status
- [ ] Update user info, change roles, activate/deactivate accounts
- [ ] Prevent admin from escalating own privileges
- [ ] Protect Super Administrator role

### 7. Analytics Module
- [ ] Track: total users, DAU/WAU/MAU, most searched buildings, popular destinations
- [ ] Date-range filtering
- [ ] Use actual database information (no fabricated stats)
- [ ] API: GET /api/analytics/overview, GET /api/analytics/users, GET /api/analytics/destinations

### 8. Audit Logging
- [ ] Track: login attempts, user creation, user updates, role changes, account deactivation, campus/building/location modifications, verification actions
- [ ] Each log: user_id, action, entity_type, entity_id, timestamp, metadata, IP address
- [ ] Prevent unauthorized modification/deletion of audit records
- [ ] API: GET /api/audit-logs

### 9. Database Architecture
- [ ] Proper constraints, indexes
- [ ] Migration support
- [ ] Avoid duplicates
- [ ] Preserve existing data

### 10. API Development
- Suggested groups per Phase 6 spec
- Adapt to existing architecture, avoid duplicates

### 11. Security Requirements
- Password hashing (already using Werkzeug)
- Authorization middleware
- Input validation
- SQL injection protection (parameterized queries via SQLAlchemy)
- XSS protection (React escaping)
- CSRF protection (consider Flask-WTF)
- CORS configuration
- Authentication rate limiting
- Secure error handling
- Environment-based secrets (.env)

### 12. Testing
- Test: register, login, logout, auth failures, role permissions, unauthorized requests, user management, campus management, building management, location verification, database constraints, audit logging, analytics

### 13. Frontend Integration
- Functional login page ✓
- Role-aware dashboard (needs work)
- Protected routes ✓
- User management interface (new)
- Campus management interface (new)
- Building management interface (new)
- Location verification interface (new)
- Analytics dashboard (new)
- Audit log interface (new)

### 14. Performance & Scalability
- Database query optimization
- Pagination
- Search and filtering
- Efficient API responses
- Reusable components

### 15. Development Workflow
- Follow the 18-step workflow from the spec
- Start with analysis, then implement incrementally