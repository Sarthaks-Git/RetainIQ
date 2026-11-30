import mongoose from 'mongoose';

// One document per customer: raw features + model scores + decision + hidden truth.
const ReasonSchema = new mongoose.Schema(
  { feature: String, value: mongoose.Schema.Types.Mixed, shap: Number, direction: String },
  { _id: false },
);

const CustomerSchema = new mongoose.Schema(
  {
    customerId: { type: String, required: true, unique: true },
    split: { type: String, enum: ['train', 'test'], index: true },
    features: { type: mongoose.Schema.Types.Mixed, required: true }, // the 19 model inputs
    actual: { churned: Number, clv: Number }, // labels from the dataset
    score: {
      churn_prob: { type: Number, index: true },
      risk_level: { type: String, index: true },
      clv: Number,
      uplift: Number,
    },
    decision: {
      segment: { type: String, index: true },
      offer: String,
      action: { type: String, index: true },
      cost: Number,
      exp_benefit: Number,
      exp_net: { type: Number, index: true },
      roi: Number,
    },
    reasons: [ReasonSchema],
    truth: { segment: String, effect: Number }, // simulated ground truth: evaluation only
    scoredAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

CustomerSchema.index({ split: 1, 'decision.exp_net': -1 });

export const Customer = mongoose.model('Customer', CustomerSchema);
