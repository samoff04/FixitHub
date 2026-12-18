# FixitHub

A platform for college students to find teammates for hackathons and projects, matched by skills, roles, goals and availability.

**Stack:** Next.js 14, TypeScript, Prisma, PostgreSQL, NextAuth, Socket.io, Zod, Tailwind CSS, SWR

## Overview

![alt text](docs/image.png)
![alt text](docs/image-1.png)
![alt text](docs/image-2.png)
![alt text](docs/image-3.png)
![alt text](docs/image-4.png)
![alt text](docs/image-5.png)

## What it does

- Profiles with skills, roles, goals and availability
- Event team builder: join a hackathon, mark yourself as looking for a team, and see ranked teams and people with a fit score and the reasons behind it
- Teams where the leader approves requests; invites work both ways, and capacity is checked in a database transaction
- Discover people with filters and match scores
- Connections, realtime direct and team chat, notifications
- Light and dark themes (follows your device, switchable from the navbar or Ctrl K)
- Export your data as JSON, add events to your calendar (.ics)
- Profile photos, resized in the browser and stored server-side
- Team chemistry score and best meeting times, worked out from each member's timezone and availability
- Event idea board: pitch an idea, back the ones you'd build, turn one into a team
- Peer endorsements from people you've teamed with, shown as a collaboration reputation
- Match explainer: every score is broken down into skills, roles, goals and availability points
- Team task board (To do, In progress, Done) with assignees and realtime updates for members
- Showcase: team leaders publish what they built, other students upvote it

## Run locally

```bash
git clone https://github.com/samoff04/FixitHub.git
cd FixitHub
npm install
cp .env.example .env
npx prisma migrate deploy
npm run dev
```

```
FixitHub/
├── .github/       
├── prisma/        
├── public/
├── tests/
├── server.ts      
└── src/
    ├── app/       
    ├── components/
    ├── hooks/
    ├── lib/       
    └── types/
```

## Author

Samarth Varshney