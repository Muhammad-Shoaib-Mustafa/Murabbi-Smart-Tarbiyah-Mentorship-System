
import React from 'react';
import {
  ChevronLeft,
  GraduationCap,
  Users,
  ShieldCheck,
  UserPlus,
  LogIn,
} from 'lucide-react';

import { LoginFields } from './Login';
import SignupFields from './Signup';
import EmailVerificationFields from './EmailVerification';

const authLayoutCss = `
.ma-root{min-height:100vh;width:100%;display:grid;grid-template-columns:minmax(420px,.92fr) minmax(500px,1.08fr);background:#f5f8f6;color:#173b36;font-family:var(--m-body,Manrope,Arial,sans-serif)}
.ma-left{position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:54px clamp(30px,5vw,76px);overflow:hidden;color:#fff;background:radial-gradient(circle at 12% 12%,rgba(214,173,89,.2),transparent 32%),radial-gradient(circle at 90% 88%,rgba(13,136,115,.28),transparent 34%),linear-gradient(145deg,#05202a 0%,#08323b 58%,#0b6255 100%)}
.ma-left:before{content:"";position:absolute;inset:0;z-index:-1;background-image:var(--m-pattern);opacity:.32;pointer-events:none}
.ma-left-inner{width:100%;max-width:650px;position:relative}.ma-brand{display:flex;align-items:center;gap:15px;margin-bottom:clamp(32px,6vh,62px);cursor:pointer;width:max-content;max-width:100%}.ma-brand img{max-width:72px;object-fit:contain}.ma-brand-copy{display:flex;flex-direction:column;gap:5px}.ma-brand-copy span{font-family:var(--m-display,Georgia,serif);font-size:27px;font-weight:700;letter-spacing:3px;color:#fff}.ma-brand-copy small{font-size:11px;letter-spacing:.35px;color:#d5e5df}
.ma-left h1{max-width:600px;margin:0 0 14px;font-family:var(--m-display,Georgia,serif);font-size:clamp(34px,3.4vw,49px);line-height:1.12;font-weight:600;color:#fff}.ma-sub{max-width:570px;margin:0;color:#d3e2dc;font-size:14px;line-height:1.8}
.ma-feats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin-top:32px;width:100%;align-items:stretch}.ma-feat{display:flex;flex-direction:column;align-items:flex-start;gap:14px;min-width:0;min-height:178px;padding:18px 16px;border:1px solid rgba(214,173,89,.32);border-radius:16px;background:rgba(255,255,255,.075);box-shadow:0 8px 24px rgba(0,0,0,.08);transition:transform .2s ease,background .2s ease,border-color .2s ease}.ma-feat:hover{transform:translateY(-3px);background:rgba(255,255,255,.12);border-color:rgba(240,217,154,.65)}.ma-feat-icon{width:43px;height:43px;flex:0 0 43px;display:grid;place-items:center;border:1px solid;border-radius:12px}.ma-feat-text h4{margin:0 0 7px;font-size:13px;font-weight:800;line-height:1.35;color:#fff}.ma-feat-text p{margin:0;color:#c6d9d2;font-size:11px;line-height:1.6}.ma-motto{margin:34px 0 0;padding-top:18px;border-top:1px solid rgba(255,255,255,.17);font-family:var(--m-display,Georgia,serif);font-size:19px;font-style:italic;color:#f0d99a}
.ma-right{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;min-height:100vh;padding:30px clamp(22px,5vw,76px) 40px;background:radial-gradient(ellipse at 100% 0%,rgba(214,173,89,.12),transparent 38%),linear-gradient(180deg,#fff 0%,#f4f8f5 100%)}.ma-topbar{width:100%;max-width:510px;margin:0 auto 22px;display:flex;align-items:center;justify-content:space-between;gap:12px}.ma-back{display:inline-flex;align-items:center;gap:6px;padding:9px 11px;border:0;border-radius:9px;background:transparent;color:#49645d;font-size:12px;font-weight:700;cursor:pointer}.ma-back:hover{background:#eaf1eb;color:#0b6255}.ma-switch{display:flex;align-items:center;gap:4px;padding:4px;border:1px solid #dbe7e1;border-radius:12px;background:#edf3ee}.ma-switch button{display:inline-flex;align-items:center;gap:6px;padding:9px 12px;border:0;border-radius:8px;background:transparent;color:#61766e;font-size:12px;font-weight:800;cursor:pointer}.ma-switch button.on{background:#fff;color:#0b6255;box-shadow:0 2px 8px rgba(5,32,42,.1)}
.ma-card{width:100%;max-width:510px;margin:0 auto;padding:clamp(25px,3.5vw,39px);border:1px solid #e0e9e3;border-radius:20px;background:#fff;box-shadow:0 18px 48px rgba(12,54,48,.09)}.ma-card-header{margin-bottom:24px}.ma-card-header h2{margin:0 0 8px;font-family:var(--m-display,Georgia,serif);font-size:clamp(28px,3vw,35px);font-weight:600;line-height:1.2;color:#12333a}.ma-card-sub{margin:0;color:#71847c;font-size:13px;line-height:1.6}.ma-card form{display:grid;gap:13px}.ma-card label{display:block;margin:0 0 6px;color:#35564d;font-size:12px;font-weight:800}.ma-field{display:flex;align-items:center;gap:10px;min-height:47px;padding:0 13px;margin-bottom:13px;border:1px solid #d9e5dd;border-radius:10px;background:#fbfdfb;color:#6b8a82}.ma-field:focus-within{border-color:#0d8873;box-shadow:0 0 0 3px rgba(13,136,115,.11)}.ma-field>svg{flex:none}.ma-field input,.ma-field select{width:100%;min-width:0;border:0;outline:0;background:transparent;color:#173b36;font:inherit;font-size:13px}.ma-field input::placeholder{color:#9aaba3}.ma-row{display:grid;grid-template-columns:1fr 1fr;gap:13px}.ma-row>div{min-width:0}.ma-eye{display:flex;align-items:center;padding:2px;border:0;background:none;color:#6b8a82;cursor:pointer}.ma-hint{margin:-7px 0 13px;color:#7a918a;font-size:11px;line-height:1.5}.ma-resend{padding:9px 13px;border:1px solid #b9d8ce;border-radius:9px;background:#f5fbf8;color:#0b7668;font:inherit;font-size:12px;font-weight:700;cursor:pointer}.ma-error{margin:0;padding:11px 13px;border:1px solid #f2c7c3;border-radius:10px;background:#fff4f2;color:#a33b32;font-size:12px;line-height:1.5}.ma-error.ok{border-color:#b9dfca;background:#f0faf3;color:#247247}.ma-submit{width:100%;min-height:49px;display:flex;align-items:center;justify-content:center;gap:9px;margin-top:5px;padding:12px 18px;border:0;border-radius:11px;background:linear-gradient(110deg,#0b6255,#0d8873);color:#fff;font-size:14px;font-weight:800;cursor:pointer;box-shadow:0 8px 18px rgba(11,98,85,.2);transition:transform .18s,filter .18s}.ma-submit:hover:not(:disabled){transform:translateY(-1px);filter:brightness(1.05)}.ma-submit:disabled{opacity:.65;cursor:not-allowed}.ma-note{margin:14px 0 0;text-align:center;color:#75867f;font-size:12px;line-height:1.7}.ma-note span{color:#0b7564;font-weight:800;cursor:pointer}.ma-note span:hover{text-decoration:underline}.ma-trust{display:flex;align-items:flex-start;justify-content:center;gap:8px;margin-top:21px;padding-top:16px;border-top:1px solid #edf1ed;color:#82928b;font-size:11px;line-height:1.6;text-align:center}.ma-trust svg{flex:none;color:#0d8873}
@media(max-width:1050px){.ma-root{grid-template-columns:minmax(330px,.85fr) minmax(430px,1.15fr)}.ma-left{padding:38px 28px}.ma-feats{grid-template-columns:1fr}.ma-feat{min-height:0;flex-direction:row;align-items:center;padding:13px 14px}.ma-feat-text p{font-size:11px}}
@media(max-width:760px){.ma-root{grid-template-columns:1fr}.ma-left{min-height:auto;padding:30px 24px}.ma-left-inner{max-width:620px}.ma-brand{margin-bottom:25px}.ma-left h1{font-size:32px}.ma-feats{grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:22px}.ma-feat{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:13px 11px}.ma-feat-text h4{font-size:12px}.ma-feat-text p{font-size:10px}.ma-motto{margin-top:22px}.ma-right{min-height:0;padding:25px 20px 34px}.ma-card{max-width:560px}}
@media(max-width:480px){.ma-feats{grid-template-columns:1fr}.ma-feat{flex-direction:row;align-items:center}.ma-feat-text p{font-size:11px}.ma-topbar{align-items:flex-start}.ma-switch button{padding:8px 9px;font-size:11px}.ma-card{padding:23px 18px}.ma-row{grid-template-columns:1fr;gap:0}}
\n/* Murabbi executive emerald-and-gold authentication finish */
.ma-root{background:#071f19;color:#fdfbf7;grid-template-columns:minmax(360px,.94fr) minmax(440px,1.06fr);background-image:radial-gradient(circle at 12% 12%,rgba(243,198,79,.12),transparent 30%),radial-gradient(circle at 86% 88%,rgba(19,111,82,.2),transparent 34%),linear-gradient(135deg,#071f19,#0b3b2e 52%,#0f4c3a)}
.ma-left{background:radial-gradient(circle at 18% 12%,rgba(243,198,79,.14),transparent 34%),radial-gradient(circle at 85% 85%,rgba(19,111,82,.3),transparent 40%),linear-gradient(145deg,#06251c 0%,#0b3b2e 56%,#0f4c3a 100%);padding:clamp(32px,4vw,64px)}
.ma-left:before{opacity:.22;background-image:repeating-linear-gradient(45deg,transparent 0 27px,rgba(243,198,79,.07) 27px 28px,transparent 28px 54px),repeating-linear-gradient(-45deg,transparent 0 27px,rgba(255,255,255,.035) 27px 28px,transparent 28px 54px)}
.ma-left-inner{animation:maFadeUp .65s cubic-bezier(.2,.7,.2,1) both}.ma-brand{gap:14px;margin-bottom:clamp(28px,5vh,52px)}.ma-brand-copy span{color:#fff;letter-spacing:.22em}.ma-brand-copy small{color:#d4e4dc}
.ma-left h1{color:#fff;text-shadow:0 3px 24px rgba(0,0,0,.18)}.ma-sub{color:#d9e8e1}.ma-feat{background:linear-gradient(145deg,rgba(255,255,255,.085),rgba(255,255,255,.035));border-color:rgba(243,198,79,.28);box-shadow:0 12px 28px rgba(0,0,0,.12),inset 0 1px 0 rgba(255,255,255,.06);backdrop-filter:blur(8px)}.ma-feat:hover{border-color:rgba(243,198,79,.65);background:linear-gradient(145deg,rgba(243,198,79,.12),rgba(255,255,255,.045))}.ma-feat-icon{border-radius:14px;background:rgba(243,198,79,.09)!important}.ma-feat-text h4{color:#fff}.ma-feat-text p{color:#d0e0d8}.ma-motto{color:#f3c64f;border-color:rgba(243,198,79,.22)}
.ma-right{position:relative;isolation:isolate;overflow:hidden;min-height:100vh;padding:clamp(24px,4vw,58px);background:radial-gradient(ellipse at 90% 8%,rgba(243,198,79,.12),transparent 38%),linear-gradient(150deg,#0b3b2e 0%,#0f4c3a 56%,#07251c 100%)}.ma-right:before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;opacity:.14;background-image:repeating-linear-gradient(45deg,transparent 0 25px,rgba(255,255,255,.08) 25px 26px,transparent 26px 50px)}
.ma-topbar{max-width:560px;margin-bottom:16px;animation:maFadeUp .5s .06s both}.ma-back{width:42px;height:42px;justify-content:center;gap:0;padding:0;border:1px solid rgba(243,198,79,.62);border-radius:50%;background:linear-gradient(145deg,#f3c64f,#eab308);color:#0b3b2e;box-shadow:0 5px 16px rgba(0,0,0,.18);transition:transform .2s,box-shadow .2s,filter .2s}.ma-back:hover{background:linear-gradient(145deg,#f8d879,#f3c64f);color:#0b3b2e;transform:translateY(-2px);box-shadow:0 9px 20px rgba(0,0,0,.24)}.ma-back svg{width:19px;height:19px}
.ma-switch{border-color:rgba(243,198,79,.28);background:rgba(255,255,255,.07);backdrop-filter:blur(10px)}.ma-switch button{color:#d7e7df}.ma-switch button.on{background:linear-gradient(120deg,#f3c64f,#eab308);color:#0b3b2e;box-shadow:0 4px 14px rgba(0,0,0,.18)}
.ma-card{position:relative;max-width:560px;border:1px solid rgba(243,198,79,.34);border-radius:24px;background:linear-gradient(145deg,rgba(255,255,255,.12),rgba(255,255,255,.055));box-shadow:0 28px 70px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.1);backdrop-filter:blur(18px);animation:maFadeUp .62s .1s cubic-bezier(.2,.7,.2,1) both}.ma-card-header h2{color:#fff}.ma-card-sub{color:#d2e4dc}.ma-card label{color:#f0d99a}
.ma-field{border-color:rgba(243,198,79,.27);border-radius:12px;background:rgba(3,28,21,.3);color:#f3c64f;transition:border-color .2s,box-shadow .2s,background .2s}.ma-field:focus-within{border-color:#f3c64f;background:rgba(3,28,21,.45);box-shadow:0 0 0 3px rgba(243,198,79,.15),0 0 18px rgba(243,198,79,.07)}.ma-field input,.ma-field select{color:#fff}.ma-field input::placeholder{color:#b8cfc4}.ma-eye{color:#f3c64f}.ma-hint{color:#c3d9ce}.ma-error{background:rgba(255,244,242,.96)}.ma-error.ok{background:rgba(240,250,243,.96)}
.ma-submit{min-height:50px;border-radius:999px;background:linear-gradient(120deg,#f3c64f,#eab308);color:#0b3b2e;box-shadow:0 10px 24px rgba(0,0,0,.2);font-weight:900;transition:transform .2s,box-shadow .2s,filter .2s}.ma-submit:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.06);box-shadow:0 14px 28px rgba(0,0,0,.25)}.ma-submit:disabled{opacity:.65}.ma-note{color:#d0e1d9}.ma-note span{color:#f3c64f}.ma-note span:hover{color:#ffe18a}.ma-trust{border-color:rgba(243,198,79,.2);color:#c7dbd1}.ma-trust svg{color:#f3c64f}
@keyframes maFadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}@media(max-width:760px){.ma-root{grid-template-columns:1fr}.ma-left{padding:32px 24px}.ma-right{min-height:0;padding:26px 20px 38px}.ma-card{margin-bottom:4px}}
/* Alignment and feature-card interaction refinement */
.ma-left{padding-top:clamp(22px,2.8vw,42px)!important;padding-bottom:clamp(28px,3.5vw,54px)!important}
.ma-brand{margin-top:0!important;margin-bottom:clamp(24px,4vh,42px)!important;align-items:center!important}
.ma-card label{display:inline-flex!important;align-items:center!important;gap:6px!important;line-height:1.35!important;vertical-align:middle!important}
.ma-card label svg{display:inline-block!important;flex:none!important;vertical-align:middle!important}
.ma-field{align-items:center!important;gap:11px!important;padding:0 14px!important;box-sizing:border-box!important}
.ma-field>svg{display:block!important;flex:none!important;align-self:center!important}
.ma-field input,.ma-field select{flex:1 1 auto!important;min-width:0!important;height:100%!important;align-self:stretch!important;display:block!important;padding:0!important;margin:0!important;line-height:1.4!important;vertical-align:middle!important}
.ma-eye{flex:0 0 30px!important;width:30px!important;height:30px!important;margin:0!important;align-self:center!important}
.ma-field input::placeholder{line-height:1.4!important}
.ma-feat{position:relative!important;overflow:hidden!important;transform:translateY(0)!important;transition:all .3s ease!important;will-change:transform,box-shadow,border-color!important}
.ma-feat:after{content:"";position:absolute;inset:0;pointer-events:none;opacity:0;border-radius:inherit;background:radial-gradient(circle at 78% 20%,rgba(243,198,79,.20),transparent 44%),radial-gradient(circle at 10% 90%,rgba(19,111,82,.20),transparent 45%);transition:opacity .3s ease}
.ma-feat:hover{transform:translateY(-4px)!important;border-color:rgba(243,198,79,.82)!important;background:linear-gradient(145deg,rgba(243,198,79,.15),rgba(255,255,255,.07))!important;box-shadow:0 18px 34px rgba(0,0,0,.2),0 0 0 1px rgba(243,198,79,.14),inset 0 1px 0 rgba(255,255,255,.1)!important}
.ma-feat:hover:after{opacity:1}
.ma-feat-icon{position:relative;z-index:1;transition:all .3s ease!important}
.ma-feat:hover .ma-feat-icon{transform:scale(1.07)!important;background:rgba(243,198,79,.16)!important;border-color:rgba(243,198,79,.75)!important;box-shadow:0 8px 20px rgba(243,198,79,.09)}
.ma-feat-text{position:relative;z-index:1}
@media(prefers-reduced-motion:reduce){.ma-feat,.ma-feat:after,.ma-feat-icon{transition:none!important}.ma-feat:hover{transform:none!important}}

/* Tightened top rhythm on authentication info panel */
.ma-left{padding-top:clamp(18px,2.2vw,34px)!important;padding-bottom:clamp(24px,3vw,42px)!important}
.ma-left-inner{transform:translateY(-4px)}
.ma-brand{margin-bottom:clamp(20px,3.1vh,34px)!important}
.ma-left h1{margin-bottom:10px!important}
.ma-sub{line-height:1.68!important}


/* Auth entry panel: spacing, text rhythm, and feature-box balance */
.ma-brand{gap:16px!important;align-items:center!important;margin-bottom:clamp(24px,3.5vh,38px)!important}
.ma-brand-back{flex:0 0 42px!important}
.ma-brand-copy{gap:8px!important;min-width:0}
.ma-brand-copy span{display:block;line-height:1.08!important;letter-spacing:.2em!important}
.ma-brand-copy small{display:block;max-width:260px;line-height:1.55!important;letter-spacing:.025em!important}
.ma-left h1{margin:0 0 16px!important;max-width:570px;line-height:1.14!important;letter-spacing:-.018em}
.ma-sub{max-width:560px!important;margin:0!important;line-height:1.75!important}
.ma-feats{margin-top:30px!important;gap:14px!important;align-items:stretch!important}
.ma-feat{height:100%;min-height:190px!important;box-sizing:border-box;padding:19px 17px!important;gap:15px!important;border-radius:17px!important;align-items:flex-start!important}
.ma-feat-icon{width:46px!important;height:46px!important;flex:0 0 46px!important;display:grid!important;place-items:center!important;border-radius:13px!important}
.ma-feat-icon svg{display:block!important;width:21px!important;height:21px!important}
.ma-feat-text{min-width:0!important;display:flex!important;flex-direction:column!important;gap:7px!important}
.ma-feat-text h4{margin:0!important;line-height:1.4!important;min-height:2.7em}
.ma-feat-text p{line-height:1.68!important;margin:0!important}
.ma-motto{margin:30px 0 0!important;padding:20px 0 2px!important;line-height:1.4!important;text-align:left}
@media(max-width:1050px){
 .ma-brand{gap:14px!important}
 .ma-feats{gap:12px!important;margin-top:26px!important}
 .ma-feat{min-height:112px!important;padding:15px 16px!important;gap:14px!important}
 .ma-feat-text h4{min-height:0!important}
 .ma-motto{margin-top:26px!important;padding-top:17px!important}
}
@media(max-width:760px){
 .ma-left-inner{transform:none!important}
 .ma-brand{gap:13px!important;margin-bottom:24px!important}
 .ma-brand-copy{gap:7px!important}
 .ma-brand-copy small{max-width:230px!important}
 .ma-left h1{margin-bottom:12px!important;line-height:1.13!important}
 .ma-sub{line-height:1.7!important}
 .ma-feats{margin-top:24px!important;gap:10px!important}
 .ma-feat{height:auto!important;min-height:160px!important;padding:14px 12px!important;gap:10px!important}
 .ma-feat-text h4{min-height:0!important;line-height:1.38!important}
 .ma-feat-text p{line-height:1.58!important}
 .ma-motto{margin-top:24px!important;padding-top:16px!important}
}
@media(max-width:480px){
 .ma-brand{gap:10px!important}
 .ma-brand-copy small{max-width:200px!important}
 .ma-feats{grid-template-columns:1fr!important;gap:10px!important}
 .ma-feat{min-height:0!important;flex-direction:row!important;align-items:center!important;padding:15px 14px!important;gap:13px!important}
 .ma-feat-icon{width:44px!important;height:44px!important;flex-basis:44px!important}
 .ma-feat-text h4{line-height:1.35!important}
 .ma-motto{text-align:left!important;margin-top:22px!important}
}
@media(prefers-reduced-motion:reduce){.ma-feat,.ma-feat:after,.ma-feat-icon{transition:none!important}.ma-feat:hover{transform:none!important}}
`;

export default function AuthPage(props) {
  const {
    authMode,
    setAuthMode,
    authRoleLocked = true,
    onAuthRoleSelect,
    selectedRole,
    setSelectedRole,
    ROLE_INFO,
    SEMESTERS,
    brandCss,
    Mark,
    setCurrentView,
    email,
    setEmail,
    password,
    setPassword,
    fullName,
    setFullName,
    department,
    setDepartment,
    rollNo,
    setRollNo,
    semester,
    setSemester,
    resetPassword,
    setResetPassword,
    resetPassword2,
    setResetPassword2,
    showPass,
    setShowPass,
    otp,
    setOtp,
    authError,
    setAuthError,
    authBusy,
    handleAuthSubmit,
    pendingVerificationEmail,
    resendVerification,
  } = props;

  const info = ROLE_INFO[selectedRole] || ROLE_INFO.mentee;

  const roleLabel = {
    mentee: 'Student',
    mentor: 'Mentor',
    coordinator: 'Coordinator',
    admin: 'Admin',
  }[selectedRole] || 'Student';

  const modeTitle =
    authMode === 'verify'
      ? 'Verify your email'
      : authMode === 'login'
        ? `${roleLabel} sign in`
        : authMode === 'forgot'
          ? 'Forgot your password?'
          : authMode === 'reset'
            ? 'Create a new password'
            : `${roleLabel} registration`;

  const modeSub =
    authMode === 'verify'
      ? 'Enter the 6-digit code sent to your email'
      : authMode === 'login'
        ? 'Sign in to access your secure portal'
        : authMode === 'forgot'
          ? 'Enter your registered email to receive a password reset code'
          : authMode === 'reset'
            ? 'Enter the 6-digit code and choose your new password'
            : 'Create your account and begin your Tarbiyah journey';

  const canSwitchRole =
    !['forgot', 'reset'].includes(authMode) &&
    (selectedRole === 'mentee' ||
      selectedRole === 'mentor' ||
      selectedRole === 'admin');

  const switchRole = (role) => {
    setSelectedRole(role);
    setAuthError('');
    if ((role === 'admin' || role === 'coordinator') && authMode !== 'login') {
      setAuthMode('login');
    }
  };

  const onResend = async () => {
    try {
      setAuthError('');
      await resendVerification(pendingVerificationEmail || email);
      setAuthError('A new verification code has been requested.');
    } catch (err) {
      setAuthError(err.message || 'Unable to request a new verification code.');
    }
  };

  if (authMode === 'choose') {
    return (
      <div className="ma-choose-root">
        <style>{brandCss}</style>
        <style>{`
          .ma-choose-root{min-height:100vh;display:grid;place-items:center;padding:clamp(18px,4vw,48px);box-sizing:border-box;background:radial-gradient(ellipse at 15% 10%,rgba(243,208,120,.22),transparent 35%),radial-gradient(ellipse at 90% 92%,rgba(19,111,82,.12),transparent 38%),linear-gradient(145deg,#FDFBF7,#F8FAF9);font-family:var(--m-body,Arial,sans-serif);position:relative;isolation:isolate;overflow:hidden}
          .ma-choose-root:before{content:"";position:absolute;inset:0;z-index:-1;opacity:.18;pointer-events:none;background-image:repeating-linear-gradient(45deg,transparent 0 24px,rgba(15,76,58,.12) 24px 25px,transparent 25px 48px),repeating-linear-gradient(-45deg,transparent 0 24px,rgba(217,119,6,.1) 24px 25px,transparent 25px 48px)}
          .ma-choose-card{width:min(100%,980px);padding:clamp(24px,4vw,48px);border:1px solid #d9e8df;border-radius:26px;background:rgba(255,255,255,.96);box-shadow:0 22px 64px rgba(11,59,46,.12);backdrop-filter:blur(10px)}
          .ma-choose-head{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:32px}
          .ma-choose-brand{display:flex;align-items:center;gap:12px;color:#0B3B2E;font-weight:900;letter-spacing:.18em}
          .ma-choose-brand small{display:block;margin-top:5px;color:#64766d;font-size:11px;letter-spacing:0}
          .ma-choose-back{border:1px solid #d9e8df;border-radius:10px;background:#ECFDF5;color:#0F4C3A;padding:10px 14px;font-weight:800;cursor:pointer;transition:background .2s,transform .2s}
          .ma-choose-back:hover{background:#d9f5e6;transform:translateY(-1px)}
          .ma-choose-title{text-align:center;margin-bottom:26px}
          .ma-choose-title h1{margin:0;color:#0B3B2E;font:600 clamp(27px,4vw,38px) var(--m-display,Georgia,serif)}
          .ma-choose-title p{margin:9px 0 0;color:#64766d;font-size:14px}
          .ma-choose-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
          .ma-choose-role{position:relative;isolation:isolate;overflow:hidden;border:1px solid #d4e8dc;border-radius:21px;padding:27px;background:linear-gradient(155deg,#fff 0%,#f3fbf6 100%);transition:transform .24s,box-shadow .24s,border-color .24s}
          .ma-choose-role:before{content:"";position:absolute;inset:-30%;z-index:-1;opacity:0;background:radial-gradient(circle at 75% 15%,rgba(243,208,120,.3),transparent 35%),repeating-linear-gradient(45deg,transparent 0 22px,rgba(15,76,58,.035) 22px 23px,transparent 23px 46px);transition:opacity .24s}
          .ma-choose-role:hover:before{opacity:1}
          .ma-choose-role:hover{transform:translateY(-5px);border-color:#91c8a8;box-shadow:0 18px 36px rgba(11,59,46,.12),0 0 0 3px rgba(19,111,82,.05)}
          .ma-choose-role.mentor{border-color:#d7e5dd;background:linear-gradient(155deg,#fff 0%,#f5faf7 100%)}
          .ma-choose-icon{width:56px;height:56px;border-radius:16px;display:grid;place-items:center;background:linear-gradient(140deg,#ECFDF5,#d8f4e5);color:#0F4C3A;border:1px solid #b8dfca;box-shadow:0 8px 20px rgba(19,111,82,.08)}
          .ma-choose-role.mentor .ma-choose-icon{background:linear-gradient(140deg,#e7f5ed,#d7e9df);color:#0B3B2E;border-color:#c6ddcf}
          .ma-choose-role h2{margin:16px 0 8px;color:#0B3B2E;font:600 24px var(--m-display,Georgia,serif)}
          .ma-choose-role p{margin:0;color:#64766d;font-size:13px;line-height:1.65}
          .ma-choose-actions{display:flex;gap:10px;margin-top:22px}
          .ma-choose-actions button{flex:1;min-height:44px;border-radius:11px;padding:10px 12px;border:1px solid #0D5C46;background:linear-gradient(110deg,#0F4C3A,#136F52);color:#fff;font-size:13px;font-weight:800;cursor:pointer;transition:transform .18s,box-shadow .18s,filter .18s}
          .ma-choose-actions button.secondary{background:#FDFBF7;color:#0F4C3A;border-color:#d6ad59}
          .ma-choose-actions button:hover{filter:brightness(1.04);transform:translateY(-2px);box-shadow:0 7px 18px rgba(11,59,46,.13)}
          /* Premium emerald role-selection screen */
          .ma-choose-root{background:radial-gradient(ellipse at 12% 10%,rgba(243,198,79,.18),transparent 32%),radial-gradient(ellipse at 88% 85%,rgba(19,111,82,.32),transparent 42%),linear-gradient(145deg,#041e18,#0B3B2E 58%,#0F4C3A)!important;color:#fff!important}
          .ma-choose-root:before{opacity:.23!important;background-image:repeating-linear-gradient(45deg,transparent 0 26px,rgba(243,198,79,.10) 26px 27px,transparent 27px 52px),repeating-linear-gradient(-45deg,transparent 0 26px,rgba(255,255,255,.035) 26px 27px,transparent 27px 52px)!important}
          .ma-choose-card{position:relative;overflow:hidden;border:1px solid rgba(243,198,79,.34)!important;border-radius:28px!important;background:linear-gradient(145deg,rgba(15,76,58,.96),rgba(5,38,30,.98))!important;box-shadow:0 28px 80px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.08)!important;backdrop-filter:blur(18px)!important}
          .ma-choose-card:before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 95% 0%,rgba(243,198,79,.13),transparent 34%),radial-gradient(circle at 0% 100%,rgba(19,111,82,.18),transparent 35%)}
          .ma-choose-head{position:relative;z-index:1;justify-content:flex-start!important;gap:16px!important;margin-bottom:34px!important}
          .ma-choose-brand{color:#fff!important;gap:12px!important;letter-spacing:.16em!important}
          .ma-choose-brand small{color:#c5d9d0!important}
          .ma-choose-back{width:42px;height:42px;flex:0 0 42px;display:grid;place-items:center;padding:0!important;border:1px solid rgba(243,198,79,.48)!important;border-radius:50%!important;background:linear-gradient(145deg,#F3C64F,#EAB308)!important;color:#0B3B2E!important;box-shadow:0 5px 16px rgba(0,0,0,.18);transition:transform .2s,box-shadow .2s,filter .2s!important}
          .ma-choose-back:hover{transform:translateX(-2px) scale(1.04)!important;filter:brightness(1.07);box-shadow:0 8px 22px rgba(0,0,0,.25)!important}
          .ma-choose-title{position:relative;z-index:1}
          .ma-choose-title h1{color:#fff!important}
          .ma-choose-title p{color:#c7dbd1!important}
          .ma-choose-grid{position:relative;z-index:1;gap:22px!important}
          .ma-choose-role{border:1px solid rgba(243,198,79,.3)!important;border-radius:22px!important;padding:clamp(22px,3vw,30px)!important;background:linear-gradient(155deg,rgba(255,255,255,.09),rgba(255,255,255,.035))!important;box-shadow:0 14px 32px rgba(0,0,0,.16),inset 0 1px 0 rgba(255,255,255,.06)!important}
          .ma-choose-role:before{background:radial-gradient(circle at 80% 5%,rgba(243,198,79,.18),transparent 38%),repeating-linear-gradient(45deg,transparent 0 22px,rgba(255,255,255,.025) 22px 23px,transparent 23px 46px)!important}
          .ma-choose-role:hover{border-color:rgba(243,198,79,.62)!important;box-shadow:0 22px 42px rgba(0,0,0,.24),0 0 0 3px rgba(243,198,79,.06)!important}
          .ma-choose-role.mentor{border-color:rgba(243,198,79,.25)!important;background:linear-gradient(155deg,rgba(255,255,255,.075),rgba(255,255,255,.025))!important}
          .ma-choose-icon{background:linear-gradient(145deg,rgba(243,198,79,.22),rgba(234,179,8,.09))!important;color:#F3C64F!important;border-color:rgba(243,198,79,.44)!important;box-shadow:0 8px 22px rgba(0,0,0,.16)!important}
          .ma-choose-role.mentor .ma-choose-icon{background:linear-gradient(145deg,rgba(243,198,79,.19),rgba(217,119,6,.08))!important;color:#F3C64F!important;border-color:rgba(243,198,79,.38)!important}
          .ma-choose-role h2{color:#fff!important}
          .ma-choose-role p{color:#c7dbd1!important}
          .ma-choose-actions{gap:11px!important}
          .ma-choose-actions button{border-color:#EAB308!important;background:linear-gradient(110deg,#F3C64F,#EAB308)!important;color:#0B3B2E!important;box-shadow:0 7px 18px rgba(0,0,0,.14)!important;font-weight:850!important}
          .ma-choose-actions button.secondary{border-color:rgba(243,198,79,.58)!important;background:rgba(255,255,255,.04)!important;color:#F3D078!important}
          .ma-choose-actions button:hover{filter:brightness(1.08)!important;box-shadow:0 10px 22px rgba(0,0,0,.22)!important}
          @media(max-width:600px){.ma-choose-head{align-items:center!important}.ma-choose-grid{grid-template-columns:1fr}.ma-choose-actions{flex-direction:column}.ma-choose-brand small{font-size:10px}}
        `}</style>

        <div className="ma-choose-card">
          <div className="ma-choose-head">
            <button
              className="ma-choose-back"
              type="button"
              aria-label="Back to landing page"
              title="Back to landing page"
              onClick={() => setCurrentView('home')}
            >
              <ChevronLeft size={20} />
            </button>

            <div className="ma-choose-brand">
              <Mark variant="light" height={48} />
              <div>
                MURABBI
                <small>Smart Tarbiyah & Mentorship System</small>
              </div>
            </div>
          </div>

          <div className="ma-choose-title">
            <h1>Welcome to Murabbi</h1>
            <p>Choose your portal to continue. Each role has its own secure login and registration.</p>
          </div>

          <div className="ma-choose-grid">
            <article className="ma-choose-role">
              <div className="ma-choose-icon"><GraduationCap size={26} /></div>
              <h2>Mentee / Student</h2>
              <p>Set goals, track growth, access AI guidance and connect with your mentor.</p>
              <div className="ma-choose-actions">
                <button type="button" onClick={() => onAuthRoleSelect('mentee', 'login')}>Student Login</button>
                <button type="button" className="secondary" onClick={() => onAuthRoleSelect('mentee', 'signup')}>Create account</button>
              </div>
            </article>

            <article className="ma-choose-role mentor">
              <div className="ma-choose-icon"><Users size={26} /></div>
              <h2>Mentor</h2>
              <p>Review mentees, organize sessions and support student Tarbiyah progress.</p>
              <div className="ma-choose-actions">
                <button type="button" onClick={() => onAuthRoleSelect('mentor', 'login')}>Mentor Login</button>
                <button type="button" className="secondary" onClick={() => onAuthRoleSelect('mentor', 'signup')}>Register as mentor</button>
              </div>
            </article>
          </div>
          <p style={{ textAlign: 'center', marginTop: 18, fontSize: 13 }}>
            Community coordinator?{' '}
            <button type="button" onClick={() => onAuthRoleSelect('coordinator', 'login')} style={{ border: 0, background: 'transparent', color: 'inherit', fontWeight: 800, textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13 }}>Coordinator sign in</button>
          </p>
        </div>
      </div>
    );
  }

  const goToLogin = () => {
    setAuthMode('login');
    setAuthError('');
    setOtp('');
    setResetPassword('');
    setResetPassword2('');
  };

  const goToForgot = () => {
    setAuthMode('forgot');
    setAuthError('');
    setOtp('');
    setResetPassword('');
    setResetPassword2('');
  };

  return (
    <div className="ma-root">
      <style>{brandCss}</style>
      <style>{authLayoutCss}</style>
      <style>{`
        .ma-brand{gap:12px;cursor:default;align-items:center}
        .ma-brand-back{width:42px;height:42px;flex:0 0 42px;display:grid;place-items:center;padding:0;border:1px solid rgba(243,198,79,.65);border-radius:50%;background:linear-gradient(145deg,#F3C64F,#EAB308);color:#0B3B2E;box-shadow:0 5px 16px rgba(0,0,0,.2);cursor:pointer;transition:transform .2s ease,box-shadow .2s ease,filter .2s ease}
        .ma-brand-back{transform:translateY(-3px)}
        .ma-brand-back:hover{transform:translateY(-5px);filter:brightness(1.06);box-shadow:0 9px 22px rgba(0,0,0,.25)}
        .ma-brand-back:focus-visible{outline:3px solid rgba(243,198,79,.35);outline-offset:3px}
        .ma-brand-back svg{width:20px;height:20px;stroke-width:2.4}
        .ma-field,.ma-field:focus-within,.ma-field:active{background:#FFFFFF!important;color:#0B3B2E!important;border-color:#D9E5DD}
        .ma-field:focus-within{border-color:#136F52!important;box-shadow:0 0 0 3px rgba(19,111,82,.14)!important}
        .ma-field>svg{align-self:center;vertical-align:middle;color:#136F52}
        .ma-field input,.ma-field select,.ma-field input:focus,.ma-field input:active{background:#FFFFFF!important;color:#0B3B2E!important;caret-color:#136F52!important;outline:none!important;box-shadow:none!important;opacity:1!important;text-align:left;line-height:1.4;vertical-align:middle}
        .ma-field input::placeholder{color:#71847C!important;opacity:1!important}
        .ma-field input:-webkit-autofill,.ma-field input:-webkit-autofill:hover,.ma-field input:-webkit-autofill:focus,.ma-field input:-webkit-autofill:active{-webkit-text-fill-color:#0B3B2E!important;caret-color:#136F52!important;transition:background-color 99999s ease-in-out 0s!important;-webkit-box-shadow:0 0 0 1000px #FFFFFF inset!important;box-shadow:0 0 0 1000px #FFFFFF inset!important;background-color:#FFFFFF!important}
        .ma-eye{align-self:center;justify-content:center;min-width:28px;min-height:28px;color:#136F52!important;line-height:1}
        .ma-eye svg{display:block;width:18px;height:18px}
        .ma-submit{display:flex;align-items:center;justify-content:center;gap:9px;background:linear-gradient(120deg,#F3C64F,#EAB308)!important;color:#0B3B2E!important;text-align:center;line-height:1.2;font-weight:900}
        .ma-submit svg{display:block;flex:0 0 auto;color:#0B3B2E!important;stroke:#0B3B2E!important}
        .ma-submit:focus-visible{outline:3px solid rgba(19,111,82,.28);outline-offset:3px}
        @media(max-width:480px){.ma-brand{gap:9px}.ma-brand-back{width:38px;height:38px;flex-basis:38px}.ma-brand img{max-width:58px}.ma-brand-copy span{font-size:23px}}
      `}</style>

      <section className="ma-left">
        <div className="ma-left-inner">
          <div
            className="ma-brand"
            onClick={() => setCurrentView('home')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && setCurrentView('home')}
          >
            <button
              type="button"
              className="ma-brand-back"
              aria-label={
                ['forgot', 'reset'].includes(authMode)
                  ? 'Back to sign in'
                  : 'Back to home'
              }
              title={
                ['forgot', 'reset'].includes(authMode)
                  ? 'Back to sign in'
                  : 'Back to home'
              }
              onClick={(e) => {
                e.stopPropagation();

                if (['forgot', 'reset'].includes(authMode)) {
                  goToLogin();
                } else {
                  setCurrentView('home');
                }
              }}
            >
              <ChevronLeft size={20} />
            </button>

            <Mark variant="light" height={64} />

            <div className="ma-brand-copy">
              <span>MURABBI</span>
              <small>AI Smart Tarbiyah Mentor System</small>
            </div>
          </div>

          <h1>{info.title}</h1>
          <p className="ma-sub">{info.sub}</p>

          <div className="ma-feats">
            {(Array.isArray(info.feats) ? info.feats : []).map((feature, index) => {
              const FeatureIcon = feature.icon;

              return (
                <article className="ma-feat" key={`${feature.t}-${index}`}>
                  <div
                    className="ma-feat-icon"
                    style={{
                      background: feature.bg || 'rgba(255,255,255,.1)',
                      borderColor: `${feature.c || '#d6ad59'}66`,
                    }}
                  >
                    {FeatureIcon
                      ? <FeatureIcon size={21} color={feature.c || '#e6c06e'} />
                      : <ShieldCheck size={21} color="#e6c06e" />}
                  </div>

                  <div className="ma-feat-text">
                    <h4>{feature.t}</h4>
                    <p>{feature.d}</p>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="ma-motto">Small Steps. Big Changes.</p>
        </div>
      </section>

      <section className="ma-right">
        <div className="ma-topbar">
          {!authRoleLocked && canSwitchRole && (
            <div className="ma-switch" role="tablist" aria-label="Choose your role">
              <button
                type="button"
                role="tab"
                aria-selected={selectedRole === 'mentee'}
                className={selectedRole === 'mentee' ? 'on' : ''}
                onClick={() => switchRole('mentee')}
              >
                <GraduationCap size={15} /> Student
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={selectedRole === 'mentor'}
                className={selectedRole === 'mentor' ? 'on' : ''}
                onClick={() => switchRole('mentor')}
              >
                <Users size={15} /> Mentor
              </button>
            </div>
          )}
        </div>

        <div className="ma-card">
          <div className="ma-card-header">
            <h2>{modeTitle}</h2>
            <p className="ma-card-sub">{modeSub}</p>
          </div>

          <form onSubmit={handleAuthSubmit}>
            {authMode === 'verify' ? (
              <EmailVerificationFields
                otp={otp}
                setOtp={setOtp}
                onResend={onResend}
              />
            ) : authMode === 'signup' ? (
              <SignupFields
                selectedRole={selectedRole}
                fullName={fullName}
                setFullName={setFullName}
                email={email}
                setEmail={setEmail}
                password={password}
                setPassword={setPassword}
                showPass={showPass}
                setShowPass={setShowPass}
                department={department}
                setDepartment={setDepartment}
                semester={semester}
                setSemester={setSemester}
                rollNo={rollNo}
                setRollNo={setRollNo}
                SEMESTERS={SEMESTERS}
                Eye={undefined}
                EyeOff={undefined}
              />
            ) : (
              <LoginFields
                authMode={authMode}
                selectedRole={selectedRole}
                email={email}
                setEmail={setEmail}
                password={password}
                setPassword={setPassword}
                showPass={showPass}
                setShowPass={setShowPass}
                resetPassword={resetPassword}
                setResetPassword={setResetPassword}
                resetPassword2={resetPassword2}
                setResetPassword2={setResetPassword2}
                otp={otp}
                setOtp={setOtp}
              />
            )}

            {authError && (
              <p
                className={`ma-error${/successfully|account created|verification code has been requested|reset code has been sent|password updated/i.test(authError) ? ' ok' : ''}`}
                role="status"
              >
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="ma-submit"
              disabled={authBusy}
            >
              {authMode === 'signup'
                ? <UserPlus size={18} />
                : authMode === 'verify' || authMode === 'reset'
                  ? <ShieldCheck size={18} />
                  : <LogIn size={18} />}

              {authBusy
                ? 'Please wait…'
                : authMode === 'login'
                  ? 'Sign in'
                  : authMode === 'forgot'
                    ? 'Send reset code'
                    : authMode === 'reset'
                      ? 'Update password'
                      : authMode === 'verify'
                        ? 'Verify email'
                        : 'Create account'}
            </button>
          </form>

          {authMode === 'login' && selectedRole !== 'admin' && selectedRole !== 'coordinator' && (
            <p className="ma-note">
              <span onClick={goToForgot}>Forgot password?</span>
            </p>
          )}

          <p className="ma-note">
            {authMode === 'forgot' ? (
              <span onClick={goToLogin}>Back to sign in</span>
            ) : authMode === 'reset' ? (
              <span onClick={goToForgot}>Back to email entry</span>
            ) : authMode === 'login' && selectedRole !== 'admin' && selectedRole !== 'coordinator' ? (
              <>
                New here?{' '}
                <span onClick={() => {
                  setAuthMode('signup');
                  setAuthError('');
                }}>
                  Create an account
                </span>
              </>
            ) : authMode === 'login' ? (
              <>Admin access is restricted to authorized administrators.</>
            ) : (
              <>
                Already registered?{' '}
                <span onClick={goToLogin}>Sign in</span>
              </>
            )}
          </p>

          <div className="ma-trust">
            <ShieldCheck size={17} />
            <span>
              Confidential, role-based access. University mentorship with privacy and care.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
