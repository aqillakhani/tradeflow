# TradeFlow Job Detail Page Implementation

## Overview

Built a complete job detail page for TradeFlow CRM with 4 files implementing:
- Job information display and management
- Line item tracking with price book integration
- Internal and customer-visible notes
- Time entry tracking and duration calculation

## Files Created

### 1. Main Page: `/src/app/(dashboard)/jobs/[id]/page.tsx`

**Purpose:** Primary job detail view

**Features:**
- Job number, customer name display with status and priority badges
- Dynamic status transition bar (buttons for each valid next status)
- Back navigation to /jobs
- Role-based buttons (Edit for manager+, Delete for owner)
- Three-column responsive layout (lg:grid-cols-3)
  - **Left (lg:col-span-2):** JobLineItems, JobNotes, JobTimeEntries
  - **Right (lg:col-span-1):** Job details card

**Components Used:**
- JobLineItems (full CRUD for line items)
- JobNotes (add/view notes)
- JobTimeEntries (time tracking)

**Key Logic:**
```typescript
// Status transitions validated against JOB_STATUS_TRANSITIONS
const validNextStatuses = JOB_STATUS_TRANSITIONS[job.status] || []
```

**State Management:**
- useParams for job ID
- useRouter for navigation
- tRPC mutations for status update and delete
- Toast notifications for feedback

---

### 2. Line Items Component: `/src/components/jobs/JobLineItems.tsx`

**Purpose:** Manage job line items (services/products)

**Features:**
- **Table Display:**
  - Description | Qty | Unit Price | Total (qty × unitPrice)
  - Subtotal row with formatting

- **Add Line Item Modal:**
  - Price book search (type-ahead) with filtering
  - Manual entry: description, quantity, unit price
  - Auto-fill from price book (name, unitPrice, unitCost, taxRate)

- **Line Item Operations:**
  - Remove with trash icon (if canEdit)
  - Edit disabled for now (future enhancement)

**tRPC Integration:**
```typescript
// Queries
api.pricebook.list.useQuery({ activeOnly: true, limit: 100 })

// Mutations
api.job.addLineItem.useMutation(...)
api.job.removeLineItem.useMutation(...)
```

**Data Flow:**
1. Load price book items on mount
2. User can search price book or enter manually
3. Selection auto-populates description and price
4. Submit calls addLineItem mutation
5. Subtotal calculated client-side

---

### 3. Notes Component: `/src/components/jobs/JobNotes.tsx`

**Purpose:** Manage internal and customer-visible notes

**Features:**
- **Add Note Form (top):**
  - Textarea for content
  - Checkbox: "Internal note (not visible to customer)"
  - Post button

- **Notes Display:**
  - User name + timestamp (formatDistanceToNow)
  - **Internal notes:** Gray background
  - **Customer notes:** White bg with blue left border
  - Chronological order (newest first)

**tRPC Integration:**
```typescript
api.job.addNote.useMutation({
  jobId: string
  content: string
  isInternal: boolean
})
```

**Styling:**
- Internal: `bg-gray-50 border-gray-300`
- Customer: `bg-blue-50 border-blue-300`
- Badge: "Internal" label on internal notes

---

### 4. Time Entries Component: `/src/components/jobs/JobTimeEntries.tsx`

**Purpose:** Track technician time on job

**Features:**
- **Table Display:**
  - User | Type (badge) | Clock In | Clock Out | Duration

- **Time Entry Types:**
  - TRAVEL (blue badge)
  - ON_SITE (green badge)
  - BREAK (yellow badge)

- **Duration Calculation:**
  - Auto-calculated if clockOut exists
  - Format: "2h 30m" (hours + minutes)
  - Falls back to durationMin from DB

- **Clock In/Out:**
  - Clock In button at top (creates ON_SITE entry)
  - Clock Out button on active entries
  - Only current user can clock out their own entries
  - Active entry highlighted (blue background)

**tRPC Integration:**
```typescript
api.job.clockIn.useMutation({
  jobId: string
  entryType: "ON_SITE" | "TRAVEL" | "BREAK"
})

api.job.clockOut.useMutation({
  id: string (entry ID)
})
```

**Permissions:**
- Anyone can clock in
- Only the clocking-in user can clock out their entry
- Other entries show "Active" status

---

### 5. Checkbox UI Component: `/src/components/ui/checkbox.tsx`

**Purpose:** Reusable checkbox input

**Implementation:**
- Simple HTML input wrapper
- Styled with Tailwind
- Accepts standard input props (id, checked, onChange)
- Used in JobNotes for internal/customer toggle

---

## Architecture Patterns

### 1. **Immutability**
All state updates use spread operators and new object creation:
```typescript
const newIds = [...selectedTechIds, techId]
setAssignedTechIds(newIds)
```

### 2. **Error Handling**
Comprehensive try-catch with toast notifications:
```typescript
const addNoteMutation = api.job.addNote.useMutation({
  onSuccess: () => toast.success("Note added"),
  onError: (err) => toast.error(err.message),
})
```

### 3. **Type Safety**
Props interfaces for all components:
```typescript
interface JobNotesProps {
  jobId: string
  notes: Array<{
    id: string
    content: string
    isInternal: boolean
    user: { name: string }
    createdAt: Date | string
  }>
}
```

### 4. **Date Handling**
Flexible date handling (Date | string) for API responses:
```typescript
const dateValue = createdAt instanceof Date ? createdAt : new Date(createdAt)
```

### 5. **Role-Based Access**
Permission checks based on user role:
```typescript
const canEdit = currentUser?.role === "OWNER" || currentUser?.role === "OFFICE_MANAGER"
const canDelete = currentUser?.role === "OWNER"
```

---

## UI/UX Features

### Loading States
- Skeleton loaders on page load
- Mutation loading indicators on buttons
- Disabled states during operations

### Feedback
- Toast notifications for success/error
- Button text changes (e.g., "Adding..." → "Add")
- Active entry highlighting

### Responsive Design
- Two-column layout on lg+ screens
- Single column on mobile
- Scrollable tables on small screens
- Flexible grid for info cards

### Accessibility
- Labels with htmlFor attributes
- Semantic HTML
- Proper button roles
- Icon + text for clarity

---

## Constants Used

```typescript
// Job status management
JOB_STATUS_LABELS - Display labels
JOB_STATUS_COLORS - Tailwind color classes
JOB_STATUS_TRANSITIONS - Valid next statuses from current status

// Job attributes
JOB_TYPE_LABELS
JOB_PRIORITY_LABELS
JOB_PRIORITY_COLORS
EQUIPMENT_TYPE_LABELS
TIME_WINDOW_LABELS
```

---

## Dependencies

### External Libraries
- `date-fns` - Date formatting and calculations
- `sonner` - Toast notifications
- `lucide-react` - Icons
- `@hookform/resolvers` - Form validation (in JobLineItems modal)
- `zod` - Schema validation (future)

### Internal
- `@/lib/trpc` - tRPC client
- `@/lib/constants` - Job/Equipment constants
- `@/components/ui/*` - UI components

---

## Future Enhancements

1. **Edit Line Items** - Update description, quantity, price
2. **Delete Notes** - Remove notes (admin only)
3. **Bulk Time Entry** - Edit past time entries
4. **Job Photos** - Add photo gallery
5. **Estimate Tracking** - Compare estimate vs actual
6. **Invoicing** - Convert to invoice
7. **Customer Communication** - Email notes
8. **Mobile Time Tracking** - Offline support

---

## Testing Recommendations

### Unit Tests
- Line item calculations (subtotal)
- Duration formatting (minutes → hours:minutes)
- Status transition validation

### Integration Tests
- Full job detail flow
- Line item add/remove
- Note creation
- Time entry clock in/out

### E2E Tests
- Complete job workflow
- Permission enforcement
- Toast notifications

---

## Performance Notes

- Line items query is paginated (limit: 100)
- Notes and time entries ordered/limited in API
- Subtotal calculated on client (no server round-trip)
- Price book search uses client-side filtering

---

## Known Issues/Todos

1. Edit button disabled (not implemented)
2. Assigned techs ID display (not user names - needs join query)
3. Price book pagination not implemented (limits to 100 items)
4. No offline support for time tracking
5. No bulk edit for line items

