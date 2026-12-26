TAJ STOCK UPDATE – PREVIEW V4

Included in this update:
- Adds a TAJ STOCK home tile with MASTER DATA and STOCK TAKEN DETAILS sections.
- MASTER DATA upload/manage action is admin-only (uses the existing Import Stock screen). Branch users get view/search access.
- Separates counted quantities and scan history by the selected inventory location on this device.
- On first launch, existing legacy shared counted quantities and scan history are assigned to the HOT LAND location, based on the reported existing data. Other branches start with separate count lists.
- Updates the service-worker cache version so the new app files can be loaded.

IMPORTANT LIMITATION:
This is a safe local branch-separation and folder-interface preview, NOT the complete cloud-synchronised TAJ STOCK release. Firebase in the supplied source is used for authentication only. Firestore shared master-data upload/download, cloud stock-count sync, and cross-device offline queue sync are NOT implemented in this package. Counts on one device will not automatically appear on another device. Do not treat the folders as central cloud storage yet.

DATA SAFETY:
Do not clear browser/app storage or delete Firebase records. The existing count data is migrated inside the app's existing local storage by branch; export a backup before testing. Test on one PDT/device first. Keep the previous ZIP as a rollback copy.

INSTALLATION:
Upload the CONTENTS of the TAJ-PDT-main folder to the root of the GitHub Pages repository, replacing same-named app files. Do not upload the outer folder as a nested folder. After deployment, open the app online and reload once so the new service worker can install.
