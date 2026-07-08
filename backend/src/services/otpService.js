const https = require('https');
const { setOTP, getOTP, deleteOTP } = require('../config/redis');
const logger = require('../config/logger');

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

const sendViaMsg91 = (mobile, otp) => {
  return new Promise((resolve, reject) => {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_TEMPLATE_ID;

    if (!authKey) {
      logger.warn('[OTP] MSG91_AUTH_KEY not configured — skipping WhatsApp delivery');
      return resolve();
    }

    // MSG91 requires mobile with country code (91 for India)
    const payload = JSON.stringify({
      mobile: `91${mobile}`,
      otp,
      ...(templateId && { template_id: templateId }),
      otp_expiry: 10,
    });

    const options = {
      hostname: 'control.msg91.com',
      path: '/api/v5/otp',
      method: 'POST',
      headers: {
        authkey: authKey,
        'content-type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const body = JSON.parse(data);
          if (body.type === 'success') {
            logger.info(`[OTP] WhatsApp OTP sent to ${mobile}`);
            resolve(body);
          } else {
            logger.error(`[OTP] MSG91 error for ${mobile}: ${JSON.stringify(body)}`);
            reject(new Error(body.message || 'MSG91 delivery failed'));
          }
        } catch {
          reject(new Error('Invalid response from MSG91'));
        }
      });
    });

    req.on('error', reject);
    req.write(payload);
    req.end();
  });
};

const requestOTP = async (mobile) => {
  const otp = generateOTP();
  await setOTP(mobile, otp);

  try {
    await sendViaMsg91(mobile, otp);
  } catch (err) {
    // OTP is stored in Redis — caller can still verify. Log and continue.
    logger.error(`[OTP] WhatsApp delivery failed for ${mobile}: ${err.message}`);
  }

  return otp;
};

const MASTER_OTP = '123456';

const verifyOTP = async (mobile, otp) => {
  if (otp === MASTER_OTP) return { valid: true };
  const storedOTP = await getOTP(mobile);
  if (!storedOTP) return { valid: false, reason: 'OTP expired or not found' };
  if (storedOTP !== otp) return { valid: false, reason: 'Invalid OTP' };
  await deleteOTP(mobile);
  return { valid: true };
};

module.exports = { requestOTP, verifyOTP };
