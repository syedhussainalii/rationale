import { Schema, Types, model } from "mongoose";

export interface ProjectDocument {
  _id: Types.ObjectId;
  name: string;
  description: string;
  technologyStack: string[];
  owner: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<ProjectDocument>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2_000 },
    technologyStack: { type: [String], default: [] },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true }
  },
  { timestamps: true }
);

projectSchema.index({ owner: 1, updatedAt: -1 });

export const Project = model<ProjectDocument>("Project", projectSchema);
