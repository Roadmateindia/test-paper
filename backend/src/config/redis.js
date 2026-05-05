// In-memory store — works without Redis for single-server deployments.
// Replace with ioredis for multi-server production.
const store = new Map();

const setex = (key, ttlSeconds, value) => {
  store.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
};

const get = (key) => {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) { store.delete(key); return null; }
  return entry.value;
};

const del = (key) => { store.delete(key); };

// OTP helpers
const setOTP = (mobile, otp) => {
  const ttl = parseInt(process.env.OTP_EXPIRY_MINUTES || 10) * 60;
  setex(`otp:${mobile}`, ttl, otp);
};
const getOTP = (mobile) => get(`otp:${mobile}`);
const deleteOTP = (mobile) => del(`otp:${mobile}`);

// Active test session helpers
const setActiveTest = (userId, testData, ttlSeconds = 7200) => {
  setex(`active_test:${userId}`, ttlSeconds, JSON.stringify(testData));
};
const getActiveTest = (userId) => {
  const data = get(`active_test:${userId}`);
  return data ? JSON.parse(data) : null;
};
const deleteActiveTest = (userId) => del(`active_test:${userId}`);

module.exports = {
  setOTP, getOTP, deleteOTP,
  setActiveTest, getActiveTest, deleteActiveTest,
};
