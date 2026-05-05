const crypto = require('crypto');
const { setOTP, getOTP, deleteOTP } = require('../config/redis');
const logger = require('../config/logger');

const OTP_LENGTH = parseInt(process.env.OTP_LENGTH) || 6;

const generateOTP = () => {
  return Math.floor(Math.pow(10, OTP_LENGTH - 1) + Math.random() * 9 * Math.pow(10, OTP_LENGTH - 1)).toString();
};

const sendOTP = async (mobile, otp) => {
  // In production, use Twilio or MSG91
  if (process.env.NODE_ENV === 'development') {
    logger.info(`[DEV MODE] OTP for ${mobile}: ${otp}`);
    return { success: true, dev: true };
  }

  try {
    // Twilio integration
    if (process.env.TWILIO_ACCOUNT_SID) {
      const twilio = require('twilio');
      const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      await client.messages.create({
        body: `Your TestPrep OTP is: ${otp}. Valid for ${process.env.OTP_EXPIRY_MINUTES || 10} minutes. Do not share with anyone.`,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: `+91${mobile}`,
      });
      return { success: true };
    }

    // MSG91 integration (alternative)
    if (process.env.MSG91_AUTH_KEY) {
      const response = await fetch('https://api.msg91.com/api/v5/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', authkey: process.env.MSG91_AUTH_KEY },
        body: JSON.stringify({
          template_id: process.env.MSG91_TEMPLATE_ID,
          mobile: `91${mobile}`,
          otp,
        }),
      });
      const data = await response.json();
      return { success: data.type === 'success' };
    }

    throw new Error('No SMS provider configured');
  } catch (err) {
    logger.error('OTP send failed:', err);
    throw err;
  }
};

const requestOTP = async (mobile) => {
  const otp = generateOTP();
  await setOTP(mobile, otp);
  await sendOTP(mobile, otp);
  logger.info(`OTP sent to ${mobile}`);
  return otp; // return only in dev
};

const verifyOTP = async (mobile, otp) => {
  const storedOTP = await getOTP(mobile);
  if (!storedOTP) return { valid: false, reason: 'OTP expired or not found' };
  if (storedOTP !== otp) return { valid: false, reason: 'Invalid OTP' };
  await deleteOTP(mobile);
  return { valid: true };
};

module.exports = { requestOTP, verifyOTP, generateOTP };
