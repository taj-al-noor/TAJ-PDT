TAJ PDT - BRANCH MAPPING TEST UPDATE

WHAT THIS UPDATE DOES
- Keeps the existing 14 inventory-location positions and their saved stock rows.
- Changes the displayed branch names to match the branch names used in Firebase.
- Adds the missing local inventory location: Zaman branch 2.
- Includes Taj branch 1 in the branch selector (it was already present as TAJ AL NOOR-BR1).
- Saves the branch-name migration in this browser/PDT's existing IndexedDB database. Existing count rows are not intentionally cleared.

IMPORTANT LIMITATION
This is NOT yet the central online stock/master-data synchronization release. Product master data and stock counts in this source remain local/file-based. The existing Firebase login checks users/{UID}, but this package does not upload/download stock_counts or products to Firestore. Do not treat counts on one PDT as centrally shared with other PDTs yet.

BRANCH NAME MAPPING
ASAS AL MADINA -> Asas al madina
EXPRESS G/R -> Express grocery
EXPRESS G/R-MOBILE -> Express mobile
FAJR ALSAMAA -> Fajar al sama
HOT LAND G/R -> Hot land grocery
MOBILE COUNTER BR-4 -> Br 4 moblie
MOBILE COUNTER-ZAMAN -> Zaman mobile
SHAMS REHAN GR -> Shams grocery
SHAMS REHAN TR -> Shams butchery
TAJ AL NOOR-BR1 -> Taj branch 1
TAJ AL NOOR-BR2 -> Taj branch 2
TAJ AL NOOR-BR3 -> Taj branch 3
TAJ AL NOOR-BR4 -> Taj branch 4
ZAMAN AL MADINA-BR -> Zaman al madina mini mart
NEW -> Zaman branch 2

FIREBASE SETUP STILL REQUIRED FOR TAJ BRANCH 1
The existing Firebase branch accounts are expected to cover the 14 existing branches. Create the additional Taj branch 1 login in Firebase Authentication > Add user. Use a unique email in the existing username format:
  <lowercase username with spaces removed>@tajpdt-login.com
Firebase password must be at least 6 characters. Do not put the password in this file or share it.

After creating the Authentication user, copy its UID. In Firestore create users/{UID} with:
  name       string   Taj branch 1
  username   string   [the exact username entered at login]
  role       string   branch
  active     boolean  true
  branchName string   Taj branch 1
  branchId   string   branch15

If your Firestore branches collection is also being maintained, create branches/branch15 with:
  name       string   Taj branch 1
  active     boolean  true
  branchId   string   branch15

Zaman branch 2 already exists in your Firebase branch list according to the details supplied. Its users/{UID} profile must use branchName = Zaman branch 2 and its existing branchId. Do not create a duplicate account if one already exists.

SAFE TESTING
1. Keep the old ZIP and export a backup from the current PDT before replacing files.
2. Test first on one Android phone/PDT, not all devices.
3. Open the updated app online and check that all 15 branch names appear.
4. Check several old branches and confirm their previously counted quantities remain present.
5. Test a login only after its Firebase users/{UID} profile matches the exact branchName.
6. Do not clear browser data or uninstall the PWA before exporting a backup.

This source has not been tested against the live Firebase project or a Zebra TC21 device. Static JavaScript syntax checks are performed on the delivered source; live login and data retention must be verified on the test device.
