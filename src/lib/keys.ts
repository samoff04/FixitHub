// One place that builds SWR keys, so pages and navbar preloading always hit
// the same cache entry.
export const keys = {
  discover(q: string, roles: string[], goals: string[], page: number, availability: string[] = []) {
    const params = new URLSearchParams({
      q,
      roles: roles.join(","),
      goals: goals.join(","),
      availability: availability.join(","),
      page: String(page),
    });
    return `/api/discover?${params.toString()}`;
  },
  teams(q: string, openOnly: boolean, mine = false) {
    const params = new URLSearchParams({ q, open: String(openOnly), mine: String(mine) });
    return `/api/teams?${params.toString()}`;
  },
  events(q: string, type: string, upcoming: boolean) {
    const params = new URLSearchParams({ q, type, upcoming: String(upcoming) });
    return `/api/events?${params.toString()}`;
  },
  profile(id: string) {
    return `/api/profile/${id}`;
  },
  teamRequests: "/api/team-requests",
  connections: "/api/connections",
  conversations: "/api/conversations",
  notifications: "/api/notifications",
  settings: "/api/settings",
};