import React from 'react';
import { Mail } from 'lucide-react';

export default function EmailVerificationFields({ otp, setOtp, onResend }) {
  return (
    <>
      <label htmlFor="ma-otp"><Mail size={14} /> Verification code</label>
      <div className="ma-field"><Mail size={17} /><input id="ma-otp" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" placeholder="6-digit code" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} required /></div>
      <button type="button" className="ma-resend" onClick={onResend}>Resend verification code</button>
    </>
  );
}
