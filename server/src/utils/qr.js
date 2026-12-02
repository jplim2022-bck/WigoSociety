import QRCode from 'qrcode';

export function getClientBaseUrl(req) {
  if (process.env.CLIENT_URL) {
    const first = process.env.CLIENT_URL.split(',')[0].trim().replace(/\/+$/, '');
    if (first) return first;
  }
  const forwardedHost = req?.headers?.['x-forwarded-host'] || req?.headers?.host;
  if (forwardedHost && !forwardedHost.startsWith('localhost:5001') && !forwardedHost.startsWith('127.0.0.1:5001')) {
    const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
    return `${proto}://${forwardedHost}`.replace(/\/+$/, '');
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return 'http://localhost:5173';
}

export function buildVerificationUrl(controlNumber, baseUrl) {
  const clientUrl = (baseUrl || getClientBaseUrl()).replace(/\/+$/, '');
  return `${clientUrl}/verify/${encodeURIComponent(controlNumber)}`;
}

export async function generateMemberQrDataUrl(controlNumber, baseUrl) {
  const verificationUrl = buildVerificationUrl(controlNumber, baseUrl);
  const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
    width: 320,
    margin: 2,
    color: {
      dark: '#111111',
      light: '#FFFFFF',
    },
  });
  return { verificationUrl, qrDataUrl };
}

