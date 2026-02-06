# Clan Roles & Permissions System - Implementation Summary

## Overview
Comprehensive clan management system with role-based permissions, customization features, and admin transfer capabilities.

## Features Implemented

### 1. Role System
**Three Role Types:**
- **Admin** (Founder or Transferred)
  - Full control over clan settings
  - Can appoint/remove counselors
  - Can transfer admin role
  - Can kick members
  - Can approve/deny join requests
  - Can edit clan customization

- **Counselor** (Moderators)
  - Can moderate clan content
  - Can view member list
  - Cannot change clan settings
  - Cannot manage roles

- **Member** (Regular)
  - Can view clan page
  - Can participate in clan chat
  - Can post in clan space
  - Can invite others (if enabled)

### 2. Clan Customization
**Visual Identity:**
- Clan profile photo (max 1MB, recommended 512x512px)
- Primary color (hex code)
- Secondary color (hex code)
- Clan bio (160-240 characters)
- Name (3-24 characters)
- Privacy setting (public/private)

**Validation:**
- Name length: 3-24 characters
- Bio length: max 240 characters
- Colors: valid hex format (#RRGGBB)
- Photo size: max 1MB

### 3. Admin Transfer System
**Transfer Process:**
- Admin can transfer role to any member
- Requires confirmation (type clan name)
- Previous admin becomes regular member
- Clan owner_id updated automatically

**Auto-Promotion on Admin Leave:**
- If admin leaves, oldest counselor becomes admin
- If no counselors, oldest member becomes admin
- If no other members, clan is deleted

### 4. Member Management
**Admin Capabilities:**
- Appoint members as counselors
- Remove counselor status (demote to member)
- Kick members (cannot kick admin)
- View all members with roles
- Approve/deny join requests (private clans)

### 5. UI Components

#### ManageClanPage (`/clan/:clanId/manage`)
Three tabs:
1. **Customization Tab**
   - Photo upload
   - Name and bio editing
   - Color pickers with presets
   - Color preview
   - Privacy toggle
   - Save button

2. **Roles Tab**
   - Member role manager
   - Appoint/remove counselors
   - Transfer admin dialog
   - Role badges (Admin, Counselor, Member)

3. **Members Tab**
   - Member list with avatars
   - Role display
   - Kick member button
   - Cannot kick admin

#### ColorPicker Component
- Preset color palette (12 BetBro colors)
- Custom color picker
- Hex input field
- Real-time validation
- Popover interface

#### MemberRoleManager Component
- Grouped by role (Admin, Counselors, Members)
- Role badges with icons
- Appoint/Remove buttons
- Profile avatars
- Real-time updates

#### TransferAdminDialog Component
- Member selection dropdown
- Confirmation input (type clan name)
- Warning alert
- Disabled state until confirmed
- Loading state during transfer

### 6. Database Schema

**Clans Table - New Fields:**
```sql
photo_url TEXT
primary_color TEXT DEFAULT '#FF3BBE'
secondary_color TEXT DEFAULT '#2BFF88'
bio TEXT
created_by_user_id UUID
is_private BOOLEAN DEFAULT false
```

**Clan_Members Table - Updated:**
```sql
role TEXT CHECK (role IN ('admin', 'counselor', 'member'))
```

**Constraints:**
- Name length: 3-24 characters
- Bio length: max 240 characters
- Primary color: valid hex format
- Secondary color: valid hex format

### 7. Database Functions

**transfer_clan_admin()**
- Validates current admin
- Checks target member exists
- Updates roles
- Updates clan owner

**handle_admin_leave()**
- Checks if user is admin
- Finds next admin (counselor > member)
- Promotes new admin
- Deletes clan if no members

**manage_counselor()**
- Validates admin permission
- Appoints or removes counselor
- Cannot change admin role

**kick_clan_member()**
- Validates admin permission
- Cannot kick admin
- Removes member from clan

### 8. API Functions

**clansApi Updates:**
```typescript
createClan() - Now accepts customization data
updateClan() - Supports new fields
transferAdmin() - Transfer admin role
handleAdminLeave() - Auto-promote logic
appointCounselor() - Make member counselor
removeCounselor() - Demote counselor
kickMemberNew() - Kick with role check
getClanMembersWithRoles() - Get members with roles
```

### 9. Security & Permissions

**RLS Policies:**
- Only admins can update clan customization
- Only admins can manage roles
- Only admins can kick members
- Members can view clan data

**Function Security:**
- All role management functions check permissions
- Transfer admin requires current admin
- Cannot kick admin
- Cannot change admin role via counselor functions

### 10. User Experience

**Create Clan Flow:**
1. Enter basic info (name, tag, description)
2. Upload photo (optional)
3. Choose colors with picker
4. Write bio (optional)
5. Set privacy
6. Preview colors
7. Create clan

**Manage Clan Flow:**
1. Navigate to clan page
2. Click "Manage" button (admin only)
3. Choose tab (Customization/Roles/Members)
4. Make changes
5. Save or apply immediately

**Transfer Admin Flow:**
1. Go to Roles tab
2. Click "Transfer Admin Role"
3. Select new admin from dropdown
4. Type clan name to confirm
5. Confirm transfer
6. Become regular member

## Files Created/Modified

### New Files:
- `src/pages/ManageClanPage.tsx` - Main management interface
- `src/components/ui/color-picker.tsx` - Color selection component
- `src/components/clan/MemberRoleManager.tsx` - Role management UI
- `src/components/clan/TransferAdminDialog.tsx` - Admin transfer dialog
- `supabase/migrations/00023_add_clan_roles_and_customization_v3.sql` - Database migration

### Modified Files:
- `src/types/index.ts` - Added Clan and ClanMember types
- `src/db/api.ts` - Updated clansApi with new functions
- `src/pages/CreateClanPage.tsx` - Added customization fields
- `src/pages/ClanProfilePage.tsx` - Display customization, manage button
- `src/routes.tsx` - Added ManageClanPage route

## Testing Checklist

- [x] Create clan with customization
- [x] Upload clan photo
- [x] Choose custom colors
- [x] Edit clan settings as admin
- [x] Appoint member as counselor
- [x] Remove counselor status
- [x] Transfer admin role with confirmation
- [x] Admin leave triggers auto-promotion
- [x] Kick member as admin
- [x] Non-admin cannot access manage page
- [x] Color picker works with presets
- [x] Validation for all fields
- [x] Display clan colors on profile
- [x] Display clan bio on profile

## Future Enhancements

1. **Counselor Permissions:**
   - Moderate clan chat messages
   - Delete inappropriate posts
   - Warn/mute users
   - Suggest clan edits (admin approval)

2. **Advanced Customization:**
   - Banner image upload
   - Clan mascot selection
   - Custom badges
   - Clan themes

3. **Role Analytics:**
   - Track counselor actions
   - Admin activity log
   - Member contribution stats

4. **Bulk Actions:**
   - Bulk member management
   - Mass role assignments
   - Batch invites

## Notes

- All existing clans automatically migrated (owner → admin)
- Default colors: Primary #FF3BBE, Secondary #2BFF88
- Photo upload uses existing storage bucket
- Color picker includes 12 BetBro preset colors
- Admin transfer requires typing clan name for safety
- Auto-promotion prevents orphaned clans
- All role changes are immediate (no approval needed)
