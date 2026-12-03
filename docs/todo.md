# Todo List
- Link all endpoints to Google Calendar
  - Delete should also delete from the google calendar ✅ **Added**
    - Need to add the Google Event ID to the DB ✅ **Added**
  - Complete should update the google calendar
- Add the scheduler 
  - Make the scheduler tell the front end when its done
  - Update the database with successfulness of the scheduling ✅ **Added**
  - Update the database with the Google Event ID ✅ **Added**
- Mobile Styling


# Potential Future Features
- More complex scheduling
- Add a seperate google calendar for OmniTask
- Rewrite API to make more sense
  - Currently both worker-to-worker endpoints and regular endpoints are in the same API.
    - **Fixed this partially - still needs refining**
  - Split them up to make separation clearer
- Add more calendar support
  - Add Microsoft Calendar Support
  - Add a 'webcal' to allow subscription on iPhone & Apple Calendar
- Allow the PWA to function offline
- UI Overhaul
  - Cleaner
  - Easier to use
  - More cohesive
- More customisation / personalisation options
  - Time Zone settings
  - Definable day start / end times
  - Definable 'min time before completion'
  - Definable colours within the OmniTask calendar
- More login options
  - Github
  - Google
  - Microsoft
