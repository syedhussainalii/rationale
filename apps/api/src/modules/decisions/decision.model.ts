import { Schema, Types, model } from "mongoose";
import { decisionStatuses, type DecisionStatus } from "./decision.types.js";

interface DecisionHistoryDocument {
  action: "created" | "updated" | "status_changed";
  occurredAt: Date;
  status: DecisionStatus;
}

export interface DecisionEmbeddingDocument {
  model: string;
  dimension: number;
  values: number[];
}

export interface DecisionDocument {
  _id: Types.ObjectId;
  project: Types.ObjectId;
  owner: Types.ObjectId;
  title: string;
  context: string;
  decision: string;
  rationale: string;
  consequences: string;
  tags: string[];
  status: DecisionStatus;
  history: DecisionHistoryDocument[];
  ai?: { categories?: string[]; tags?: string[]; summary?: string };
  embedding?: DecisionEmbeddingDocument;
  createdAt: Date;
  updatedAt: Date;
}

const historySchema = new Schema<DecisionHistoryDocument>(
  {
    action: { type: String, enum: ["created", "updated", "status_changed"], required: true },
    occurredAt: { type: Date, required: true },
    status: { type: String, enum: decisionStatuses, required: true }
  },
  { _id: false }
);

const embeddingSchema = new Schema<DecisionEmbeddingDocument>(
  {
    model: { type: String, required: true },
    dimension: { type: Number, required: true },
    values: { type: [Number], required: true }
  },
  { _id: false }
);

const decisionSchema = new Schema<DecisionDocument>(
  {
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    context: { type: String, required: true, trim: true, maxlength: 10_000 },
    decision: { type: String, required: true, trim: true, maxlength: 10_000 },
    rationale: { type: String, required: true, trim: true, maxlength: 10_000 },
    consequences: { type: String, required: true, trim: true, maxlength: 10_000 },
    tags: { type: [String], default: [] },
    status: { type: String, enum: decisionStatuses, default: "Proposed", required: true },
    history: { type: [historySchema], default: [] },
    ai: {
      categories: { type: [String], default: [] },
      tags: { type: [String], default: [] },
      summary: { type: String, default: "" }
    },
    embedding: { type: embeddingSchema, select: false }
  },
  { timestamps: true }
);

decisionSchema.index({ owner: 1, project: 1, updatedAt: -1 });
decisionSchema.index({ owner: 1, status: 1, updatedAt: -1 });
decisionSchema.index({ owner: 1, tags: 1 });
decisionSchema.index({ title: "text", context: "text", decision: "text", rationale: "text" });

export const Decision = model<DecisionDocument>("Decision", decisionSchema);
