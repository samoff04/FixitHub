/**
 * Fields that are safe to show other signed-in users.
 * Never spread `user: true` into a response — it includes email + passwordHash.
 */
export const publicUserSelect = {
  id: true,
  name: true,
  username: true,
  avatarUrl: true,
  bio: true,
  college: true,
  gradYear: true,
  goals: true,
  roles: true,
  availability: true,
  isOnline: true,
  skills: { select: { id: true, level: true, skillId: true, skill: { select: { id: true, name: true, category: true } } } },
} as const;

export const miniUserSelect = {
  id: true,
  name: true,
  username: true,
  avatarUrl: true,
  isOnline: true,
} as const;

export const memberInclude = {
  include: {
    user: {
      select: {
        ...miniUserSelect,
        roles: true,
        availability: true,
        skills: { select: { skillId: true, level: true, skill: { select: { id: true, name: true } } } },
      },
    },
  },
} as const;
