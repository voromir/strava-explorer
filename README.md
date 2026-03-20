# Strava Explorer

A React app that connects to the Strava API and gives you a personal dashboard for your training data.

## Features

- OAuth login with your Strava account
- Athlete profile and location
- Running, cycling, and swimming stats — recent, year-to-date, and all-time
- Paginated activity feed with distance, time, pace/speed, elevation, and heart rate
- Filter activities by sport type (Run, Ride, Swim, Walk, Other)

## Setup

1. Create a Strava API application at [strava.com/settings/api](https://www.strava.com/settings/api)
2. Set the **Authorization Callback Domain** to `localhost`
3. Copy `.env.example` to `.env` and fill in your client ID and secret:

```
VITE_STRAVA_CLIENT_ID=your_client_id
VITE_STRAVA_CLIENT_SECRET=your_client_secret
```

4. Install dependencies and start the dev server:

```bash
npm install
npm run dev
```

## Tech stack

- React 19 + TypeScript
- Vite
- Strava API v3
