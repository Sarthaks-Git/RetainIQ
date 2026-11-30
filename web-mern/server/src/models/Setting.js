import mongoose from 'mongoose';

// Key/value settings, e.g. key "pipeline_config" holds the frozen decision config from M5.
const SettingSchema = new mongoose.Schema(
  { key: { type: String, unique: true }, value: mongoose.Schema.Types.Mixed, updatedAt: { type: Date, default: Date.now } },
  { versionKey: false },
);

export const Setting = mongoose.model('Setting', SettingSchema);
