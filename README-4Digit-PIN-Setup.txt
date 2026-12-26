TAJ PDT — FREE FIREBASE BRANCH LOGIN UPDATE v1

This source replaces the paid Cloud Functions 4-digit PIN flow with Firebase Authentication email/password sign-in. It does NOT require Firebase Blaze or Cloud Functions.

BRANCH LOGIN
- Staff select their branch, enter username (minimum 2 characters) and password (minimum 6 characters).
- Login email is username lowercased with spaces removed + @tajpdt-login.com. No mailbox is needed for these synthetic login emails.
- Create the Authentication account manually in Firebase Console > Authentication > Users > Add user.
- Copy the new UID. In Firestore > users, create a document with that exact UID and fields: role (string) = branch; active (boolean) = true; branchName (string) = exact branch name; branchId (string) = branch01 ... branch14; username (string) = login username.
- For password reset, use Firebase Authentication console. Do not delete the profile or existing branch data.

ADMIN
The existing admin login remains the current Firebase admin email/password and lowercase users/{admin UID} profile with role=admin and active=true.

DEPLOY SAFELY
1. Back up the GitHub repository and Firestore data first.
2. Upload the contents of TAJ-PDT-main to the GitHub Pages repository root, replacing only matching app source files. Do not delete Firestore collections.
3. Review firestore.rules against your actual stock document fields before publishing. Admin retains full access; branch users can read their own user profile and products and access stock records tagged with their branch identity.
4. Create ONE test branch account first and test on ONE device.

IMPORTANT LIMITATIONS
- This is source code, not a signed APK.
- This update removes Cloud Functions dependency from branch login.
- The existing app stores stocktake state locally and uses config.json/data.json file publishing. This package does NOT implement central Firestore master-data distribution or automatic Firestore stock-count synchronization between PDTs. Do not assume data is shared between devices until that separate sync feature is implemented and tested.
- Existing 14 branch documents, products, and stock_counts are not deleted or migrated by this update.
