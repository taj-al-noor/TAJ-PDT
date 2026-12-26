TAJ PDT — Branch Login Update v1

This build keeps the existing app data and branch list from the supplied Firebase Diagnostic v2 source. It adds one Firebase username/password login per branch, an admin Branch Access screen to create branch accounts, removes Undo, removes the 300-row display limit, increases typing delay, and adds barcode/quantity warnings.

IMPORTANT LIMITATION
This is the first branch-login build. It does NOT yet implement cloud master-data upload/download or automatic offline stock-count synchronization across PDT devices. Existing local data is not uploaded or deleted by this build. Do not clear Firestore or replace your existing branches/products/stock_counts data.

Deploy
1. Keep a backup of the current GitHub repository before replacing files.
2. Extract this ZIP. Upload the contents of TAJ-PDT-main/ to the root of your GitHub Pages repository, replacing the matching app files.
3. In Firebase Console > Firestore Database > Rules, replace the rules with the contents of firestore.rules and Publish. This preserves admin access and allows branch accounts to read their own branch document and write their own stock counts.
4. Open the app online and sign in with your existing admin email/password.
5. Open Branch Access. Create a unique username and password for each branch. Save each password securely; the app does not display it again.
6. On each PDT, select its branch and sign in with that branch username/password.

Branch account usernames are converted internally to Firebase Authentication email addresses ending in @tajpdt-login.com. Staff only need the username shown in Branch Access and the password. No email inbox is needed.

Safety notes
- Do not delete your existing Firestore branch documents. The app merges account fields into a matching branch document when it can identify it, or uses branch01, branch02, etc.
- This version has not been connected to live Firebase data from this build environment. Test with ONE branch/PDT first before rolling out to all devices.
- To reset a branch password or replace an existing branch account, this first build needs an additional secure admin workflow; do not delete Firebase Authentication users manually without checking their branch document.
