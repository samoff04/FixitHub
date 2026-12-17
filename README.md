# FixitHub

A platform for college students to find teammates for hackathons and projects, matched by skills, roles, goals and availability.

**Stack:** Next.js 14, TypeScript, Prisma, PostgreSQL, NextAuth, Socket.io, Zod, Tailwind CSS, SWR

## Overview

![alt text](docs/image.png)
![alt text](docs/image-1.png)
![alt text](docs/image-2.png)
![alt text](docs/image-3.png)

## What it does

- Profiles with skills, roles, goals and availability
- Event team builder: join a hackathon, mark yourself as looking for a team, and see ranked teams and people with a fit score and the reasons behind it
- Teams where the leader approves requests; invites work both ways, and capacity is checked in a database transaction
- Discover people with filters and match scores
- Connections, realtime direct and team chat, notifications
- Reports and admin review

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
├── prisma/        
├── public/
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