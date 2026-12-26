TAJ PDT - Branch Data Separation v4

Purpose
- Fix branch login so it switches to the selected branch's own saved stock-count sheet.
- Previously, Firebase branch login changed the branch number but did not switch the stock-count sheet. This could show Hot Land Grocery's saved counts after logging in as Taj branch 4.
- When the old shared Count1 sheet contains counts, the update moves those existing counts into "Count - Hot land grocery" once, based on the user's confirmation that these are Hot Land Grocery's saved stock records. If a Hot Land sheet already contains records, the old Count1 sheet is preserved separately as "Legacy - Count1 (preserved)" instead of overwriting it.
- The update preserves the product master, branch list, system stock data, and existing Firebase login setup.

Important limitation
- This update separates stock-count sheets on the same device/browser. It does NOT add cloud synchronization of stock counts between different PDT devices. The existing app still stores stock counts locally.

Install
- Keep a copy of the currently published app/source ZIP before replacing files.
- Extract this ZIP and upload the contents of the TAJ-PDT-main folder to the existing TAJ-PDT GitHub repository's main branch, replacing the corresponding files.
- Do not delete the Firebase project, Firestore collections/documents, or browser/app storage.
- After publishing, open the app online once on each PDT so the new service worker can update.

Test
1. Sign in as Hot Land Grocery and confirm its existing stock details remain visible.
2. Sign out.
3. Sign in as Taj branch 4 and confirm Hot Land Grocery details are not shown.
4. Do not clear data if anything looks unexpected; stop and report what appears.
