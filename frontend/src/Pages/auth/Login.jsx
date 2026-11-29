import React from 'react';
import {
  Mail,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';

export function LoginFields({
  authMode,
  selectedRole,
  email,
  setEmail,
  password,
  setPassword,
  showPass,
  setShowPass,
  resetPassword,
  setResetPassword,
  resetPassword2,
  setResetPassword2,
  otp,
  setOtp,
}) {
  // STEP 1: Request password reset OTP
  if (authMode === 'forgot') {
    return (
      <>
        <label htmlFor="ma-reset-email">
          <Mail size={14} /> Registered email
        </label>

        <div className="ma-field">
          <Mail size={17} />
          <input
            id="ma-reset-email"
            type="email"
            placeholder="Enter your registered email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>
      </>
    );
  }

  // STEP 2: Verify OTP and set new password
  if (authMode === 'reset') {
    return (
      <>
        <label htmlFor="ma-reset-email">
          <Mail size={14} /> Registered email
        </label>

        <div className="ma-field">
          <Mail size={17} />
          <input
            id="ma-reset-email"
            type="email"
            value={email}
            readOnly
            required
            autoComplete="email"
          />
        </div>

        <label htmlFor="ma-reset-otp">
          <KeyRound size={14} /> Password reset code
        </label>

        <div className="ma-field">
          <KeyRound size={17} />
          <input
            id="ma-reset-otp"
            type="text"
            placeholder="Enter 6-digit code"
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
            }
            required
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            autoComplete="one-time-code"
          />
        </div>

        <label htmlFor="ma-reset-pass">
          <Lock size={14} /> New password
        </label>

        <div className="ma-field">
          <Lock size={17} />
          <input
            id="ma-reset-pass"
            type="password"
            placeholder="8+ chars, uppercase, number & symbol"
            value={resetPassword}
            onChange={(e) => setResetPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </div>

        <label htmlFor="ma-reset-pass2">
          <Lock size={14} /> Confirm new password
        </label>

        <div className="ma-field">
          <Lock size={17} />
          <input
            id="ma-reset-pass2"
            type="password"
            placeholder="Re-enter new password"
            value={resetPassword2}
            onChange={(e) => setResetPassword2(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </div>
      </>
    );
  }

  // NORMAL LOGIN
  return (
    <>
      <label htmlFor="ma-email">
        <Mail size={14} /> Email address
      </label>

      <div className="ma-field">
        <Mail size={17} />
        <input
          id="ma-email"
          type="email"
          placeholder={`${selectedRole === 'mentee' ? 'student' : selectedRole}@riphah.edu.pk`}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
      </div>

      <label htmlFor="ma-pass">
        <Lock size={14} /> Password
      </label>

      <div className="ma-field">
        <Lock size={17} />
        <input
          id="ma-pass"
          type={showPass ? 'text' : 'password'}
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={1}
          autoComplete="current-password"
        />

        <button
          type="button"
          className="ma-eye"
          onClick={() => setShowPass(!showPass)}
          aria-label={showPass ? 'Hide password' : 'Show password'}
        >
          {showPass ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>
      </div>
    </>
  );
}
