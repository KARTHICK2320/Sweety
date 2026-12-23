# Sweety Blood Glucose Tracker

Frontend demonstration for the Kenpath Junior Full Stack Developer assignment. The app uses React, JavaScript, Vite, React Router, CSS and Lucide React icons. It has no backend or database.

## Run locally

1. Install Node.js (version 20.19+ or 22.12+).
2. From this folder, install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open the local URL printed by Vite.

## Finding and editing components

See [Component command-line reference](./COMPONENT-CLI-REFERENCE.md) for PowerShell commands to open each page and component directly, and to find its styles or behavior.

## Demo login

- Email: `demo@sweety.app`
- Password: `sweety123`

Register starts a local demonstration session. The Login page also accepts the demo account above. Session and readings data are stored in browser local storage for demonstration only; authentication is not secure and does not provide server-side user isolation. Passwords entered during Register are not persisted in browser storage.

## Frontend behavior

- Readings page supports date selection and add, edit and delete interactions.
- A day allows one reading in each of the four assignment slots, with no more than four readings.
- Values must be whole numbers from 40 to 600 mg/dl. Future dates are rejected.
- Reports show daily, month-to-date and previous calendar month highest, lowest, average and count. The daily report lists each reading.
- The report date can be changed to inspect another day and its associated periods.

## Notes and future improvements

- This phase uses realistic mock readings and browser local storage only.
- A production version needs the assignment's Express API, PostgreSQL constraints, bcrypt password hashing and server-side ownership checks. Those are outside this frontend phase.
- The assignment specifies Asia/Kolkata for judging “today”; the frontend uses that time zone for the future-date limit.

## Checks

Run the focused validation and report calculation checks with `npm test`, and create a production build with `npm run build`.

This repository currently contains only the frontend. Backend-side validation, Express, PostgreSQL, bcrypt, server-side authentication, and database ownership checks are not implemented.
