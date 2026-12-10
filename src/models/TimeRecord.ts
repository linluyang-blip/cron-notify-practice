import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const TimeRecordSchema = new Schema({
  time: { type: Date, required: true, default: Date.now },
});

export type TimeRecord = InferSchemaType<typeof TimeRecordSchema>;

export const TimeRecordModel: Model<TimeRecord> =
  (mongoose.models.TimeRecord as Model<TimeRecord>) ||
  mongoose.model<TimeRecord>("TimeRecord", TimeRecordSchema);
