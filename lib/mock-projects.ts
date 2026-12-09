export type ProjectAccess = "owner" | "collaborator"

export interface MockProject {
  id: string
  name: string
  slug: string
  access: ProjectAccess
}

export const mockProjects: MockProject[] = [
  {
    id: "project-atlas",
    name: "Atlas Platform",
    slug: "atlas-platform",
    access: "owner",
  },
  {
    id: "project-realtime",
    name: "Realtime Gateway",
    slug: "realtime-gateway",
    access: "owner",
  },
  {
    id: "project-billing",
    name: "Billing Service",
    slug: "billing-service",
    access: "owner",
  },
  {
    id: "project-search",
    name: "Search Cluster",
    slug: "search-cluster",
    access: "collaborator",
  },
  {
    id: "project-mobile",
    name: "Mobile Backend",
    slug: "mobile-backend",
    access: "collaborator",
  },
]
