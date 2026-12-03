export interface ProjectResponse {
  id: string;
  name: string;
  description: string;
  technologyStack: string[];
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
}
