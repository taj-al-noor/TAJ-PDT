TAJ PDT - FREE FIREBASE BRANCH LOGIN (15 BRANCHES)

Firebase Authentication Email/Password is used for admin and branch login. Firebase password minimum is 6 characters. This setup does not use Cloud Functions and does not require upgrading to the Blaze billing plan.

BRANCH LOGIN EMAIL FORMAT
The app converts the branch username to lowercase, removes spaces, and appends @tajpdt-login.com.
Example: username "Taj Branch 1" becomes tajbranch1@tajpdt-login.com.
Use the same username in the Firestore users/{UID} profile.

FIRESTORE USER PROFILE
For every Firebase Authentication user, create a document in the lowercase users collection. The document ID must be that Authentication user's exact UID.

Branch profile fields:
  name       string   [branch display name]
  username   string   [same username typed in the app]
  role       string   branch
  active     boolean  true
  branchName string   [exact branch display name from the app selector]
  branchId   string   [stable unique branch ID]

Admin profile remains users/{ADMIN_UID} with role=admin and active=true.

BRANCHES IN THIS TEST PACKAGE
1. Asas al madina
2. Express grocery
3. Express mobile
4. Fajar al sama
5. Hot land grocery
6. Br 4 moblie
7. Zaman mobile
8. Shams grocery
9. Shams butchery
10. Taj branch 1 (new Firebase account required; branchId branch15)
11. Taj branch 2
12. Taj branch 3
13. Taj branch 4
14. Zaman al madina mini mart
15. Zaman branch 2 (existing Firebase branch; confirm its profile uses this exact branchName)

IMPORTANT DATA LIMITATION
Firebase is currently used for authentication only. This source still stores product master data and stock counts locally/on files. It does NOT yet implement central Firestore master-data upload/download or stock-count synchronization between PDT devices. Do not assume one PDT's count is automatically visible on another PDT.

Do not delete existing Firestore documents or clear PDT browser data. Export a backup before testing. Test one device first.
