import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0, min: 0 },
  },
  { versionKey: false }
);

const Counter = mongoose.model('Counter', counterSchema);

/**
 * Atomically generates the next unique WIGO SOCIETY Control Number (e.g. WS-0001).
 * Uses a persistent counter document so deactivated/deleted numbers are never reused.
 */
export async function generateNextControlNumber() {
  const updated = await Counter.findByIdAndUpdate(
    'member_control_number',
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  const padded = String(updated.seq).padStart(4, '0');
  return `WS-${padded}`;
}

/**
 * Ensures the counter is at least as high as the highest existing WS-XXXX number
 * (useful during initial seeding).
 */
export async function syncControlNumberCounter(minSeq) {
  const existing = await Counter.findById('member_control_number');
  if (!existing || existing.seq < minSeq) {
    await Counter.findByIdAndUpdate(
      'member_control_number',
      { $max: { seq: minSeq } },
      { upsert: true, new: true }
    );
  }
}

export default Counter;

