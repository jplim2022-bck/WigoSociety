import QRCode from 'qrcode';

export function buildVerificationUrl(controlNumber, baseUrl) {
  const clientUrl = (baseUrl || process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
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

