CTGC COMMUNITY DROPS — LOCAL IMPLEMENTATION PATCH

Included
- supabase/community-drops.sql: additive schema, RLS, public RPCs and admin RPCs.
- app/community-drops/page.tsx: public FR/EN/AR catalogue, interest registration, preorder registration and idea suggestions.
- app/protected/community-drops/page.tsx: admin campaign creation and editing, campaign workflow, preorder/payment verification and idea moderation.
- apply-navigation.ps1: safely adds public/admin navigation entries to the existing navigation components and homepage desktop/footer links without replacing those files.

INSTALLATION
1. Run supabase/community-drops.sql in the CTGC Supabase SQL Editor. This is additive; it does not alter existing CTGC tables or the application-cvs / ctgc-media storage buckets.
2. Copy the app folder into the project root, merging folders. Do not overwrite existing files other than adding these two new page.tsx files.
3. From the project root, run the script at its extracted location:
   powershell -ExecutionPolicy Bypass -File .\ctgc-community-drops\apply-navigation.ps1
   (If you extracted the ZIP contents directly into a folder named ctgc-community-drops, adjust the path to that folder.)
4. Run npm run build.

ROUTES
- Public: /community-drops
- Admin: /protected/community-drops

BUSINESS RULES
- Anyone can register interest and suggest a product; no payment is collected during interest collection.
- When the interest target is reached, active CTGC members receive the configured priority window.
- Public preorders become available after the priority window.
- Preorders are recorded as pending_payment. The CTGC team contacts the customer and verifies payment manually; no payment provider or live payment integration is configured.
- Only verified paid quantities count toward the supplier minimum. The admin RPC prevents starting production before the paid target is met.
- The feature does not automatically place supplier orders or process refunds. It provides the campaign/order workflow and payment verification records. Admins can edit campaign titles, descriptions, images, price, targets, priority window and deadline.

IMPORTANT
- Work locally only. Do not push GitHub or deploy Netlify unless explicitly authorized.
- The patch was authored against the latest project source snapshot available in this conversation, which predates the user's newest local changes. It intentionally avoids overwriting existing shared components; the navigation script makes targeted additions.
- The SQL assumes the existing CTGC public.is_admin() helper and public.members(user_id,status,expires_at) columns already exist.
