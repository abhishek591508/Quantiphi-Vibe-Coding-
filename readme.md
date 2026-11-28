# Travel Planner

A MERN trip workspace: pin places, lay them out as days, store documents, and watch one budget bar. The bar is calculated on the server.

## Run it

MongoDB should be running locally. This project expects `mongodb://127.0.0.1:27017/travel_planner`.

```powershell
npm install
npm run install:all
npm run dev
```

- App: http://localhost:5173
- API: http://localhost:5000/api/health

- UI
- <img width="900" height="400" alt="Screenshot 2026-11-28 190003" src="https://github.com/user-attachments/assets/e4601240-be28-4f95-9953-af460ab2489e" />

-<img width="900" height="400" alt="Screenshot 2026-11-28 190109" src="https://github.com/user-attachments/assets/3e8f8b9f-8212-4ba1-913d-0748acddc22d" />



The login page prints that health check: database, Places, and the assistant. Places and the assistant stay "missing" until you add keys. The rest of the app still works. You can pin a place by typing coordinates.

Copy `server/.env.example` if `server/.env` is missing. Copy `client/.env.example` to `client/.env` before setting a Maps key. Restart the process after changing either file. `node --watch` does not reload when only `.env` changes.

```powershell
npm test
```

Those tests cover the budget math and the calendar-day helper. They do not need MongoDB.

## Where a click goes

The browser calls `/api/...` on port 5173. Vite forwards that to Express on port 5000. The login cookie is stored for port 5173, so the browser sends it on the next call. Leave `VITE_API_URL` empty so this stays true.

Example, saving an activity cost:

1. The timeline form calls `api.updateActivity` in `client/src/api.js`.
2. `PATCH /api/trips/:id/days/:date/activities/:activityId` in `server/src/routes/trips.js` checks the cookie and the body.
3. `updateActivity` in `server/src/services/trips.js` writes that one activity and saves the trip.
4. `presentTrip` in `server/src/services/present.js` attaches `budget` from `calculateBudget`.
5. The page refetches the trip. `BudgetBar` displays `trip.budget`. It does not add the costs itself.

If the bar looks wrong, log the return value inside `calculateBudget`. If the JSON `budget` is already wrong, the React component is not the bug.

## Layout

```
client/   React UI (Vite)
server/   Express API
  src/routes        thin: validate, call a service, send JSON
  src/services      budget, dates, trips, places, documents, assistant, llm
  src/models        User, Trip, Message
```

One trip document holds destinations, days, and file metadata. Chat messages are a separate collection.

## Keys

| Variable | Where | What breaks without it |
|---|---|---|
| `MONGODB_URI`, `JWT_SECRET` | `server/.env` | The API refuses to start |
| `GOOGLE_PLACES_API_KEY` | `server/.env` | Search returns `PLACES_UNAVAILABLE`. Enable Places API (New). |
| `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` | `server/.env` | Assistant returns `LLM_UNAVAILABLE`. Any OpenAI-compatible chat endpoint works. |
| `VITE_GOOGLE_MAPS_KEY` | `client/.env` | The map panel lists coordinates instead of drawing a map. Restrict this key by HTTP referrer. |

## Decisions worth remembering

- Dates are `YYYY-MM-DD` strings stepped in UTC. A `Date` parsed in local time would move a morning activity onto the previous day.
- `calculateBudget` is the only adder. A zero or empty limit means no percent, so the bar is not a divide-by-zero.
- The copilot can propose activities. Accept calls `insertActivity`, the same function the timeline form uses, then saves once. A bad suggestion does not leave half a day behind. The model has no database access.
- Uploaded files are not in a public folder. `GET /api/trips/:id/documents/:docId/file` checks the owner. The client receives a short text preview. The full text stays in Mongo for the document assistant.
- Express 4 does not catch a rejected `async` route. Routes go through `asyncHandler`, and errors share the shape `{ error: { code, message } }`.
- The trip list refetches after a save instead of merging the response by hand, so the map, cards, timeline, and bar cannot disagree.

## When something breaks

| What you see | Look here |
|---|---|
| Login page says the API is not reachable | The server terminal. `npm run dev` from the repo root starts both. |
| `401` on every call | Cookie missing. `credentials: "include"` is in `client/src/api.js`. `VITE_API_URL` should be empty in local dev. |
| `400` and the service never logs a write | Zod rejected the body. The message names the field. |
| Bar does not match the rows | `server/src/services/budget.js`, then the `budget` field on `GET /api/trips/:id`. |
| Day shifted by one | Something turned a `YYYY-MM-DD` string into a local `Date`. |
| Search fails, custom pin works | `GOOGLE_PLACES_API_KEY` and the server log line `Places: not set`. |
| Map area lists coordinates | `VITE_GOOGLE_MAPS_KEY`, then the browser console. The server is not involved. |
| Assistant says the key is missing | `LLM_API_KEY`. Copilot and Documents are different routes in the Network tab. |
| Upload works, document answers cannot find the text | The document card says "No text extracted." Images do not extract. PDFs and `.txt` do. |

