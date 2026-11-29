import React from 'react';
import { User, Mail, Lock, Building2, GraduationCap } from 'lucide-react';

export default function SignupFields({
  selectedRole, fullName, setFullName, email, setEmail, password, setPassword,
  showPass, setShowPass, department, setDepartment, semester, setSemester,
  rollNo, setRollNo, SEMESTERS, Eye, EyeOff,
}) {
  return (
    <>
      <label htmlFor="ma-name"><User size={14} /> Full name</label>
      <div className="ma-field"><User size={17} /><input id="ma-name" type="text" placeholder="Enter your full name" value={fullName} onChange={(e) => setFullName(e.target.value.replace(/[^a-zA-Z\s.'-]/g, ''))} required autoComplete="name" pattern="[A-Za-z\s.'-]+" title="Name can contain letters, spaces, apostrophes, dots and hyphens only." /></div>
      <label htmlFor="ma-email"><Mail size={14} /> Email address</label>
      <div className="ma-field"><Mail size={17} /><input id="ma-email" type="email" placeholder={`${selectedRole === 'mentee' ? 'student' : selectedRole}@riphah.edu.pk`} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></div>
      <label htmlFor="ma-pass"><Lock size={14} /> Password</label>
      <div className="ma-field"><Lock size={17} />
        <input id="ma-pass" type={showPass ? 'text' : 'password'} placeholder="Create a strong password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" pattern="(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{7,}" title="Use at least 8 characters, start with an uppercase letter, and include a number and a special character." />
        <button type="button" className="ma-eye" onClick={() => setShowPass(!showPass)} aria-label={showPass ? 'Hide password' : 'Show password'}>{showPass ? <Eye size={18} /> : <EyeOff size={18} />}</button>
      </div>
      <p className="ma-hint">Use 8+ characters, start with a capital letter, and include a number and a symbol.</p>
      {selectedRole === 'mentee' && (
        <>
          <label htmlFor="ma-dept"><Building2 size={14} /> Department / program</label>
          <div className="ma-field"><Building2 size={17} /><input id="ma-dept" type="text" placeholder="e.g. Computer Science" value={department} onChange={(e) => setDepartment(e.target.value)} required /></div>
          <div className="ma-row">
            <div>
              <label htmlFor="ma-sem"><GraduationCap size={14} /> Semester</label>
              <div className="ma-field"><GraduationCap size={17} /><select id="ma-sem" value={semester} onChange={(e) => setSemester(e.target.value)} required><option value="">Select semester</option>{SEMESTERS.filter((x) => x !== 'Other').map((x) => <option key={x} value={x}>{x}</option>)}</select></div>
            </div>
            <div>
              <label htmlFor="ma-sap"><User size={14} /> Student ID <em>(optional)</em></label>
              <div className="ma-field"><User size={17} /><input id="ma-sap" type="text" placeholder="SAP ID" value={rollNo} onChange={(e) => setRollNo(e.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" /></div>
            </div>
          </div>
        </>
      )}
      {(selectedRole === 'mentor' || selectedRole === 'coordinator') && (
        <>
          <label htmlFor="ma-dept2"><Building2 size={14} /> Department / program</label>
          <div className="ma-field"><Building2 size={17} /><input id="ma-dept2" type="text" placeholder={selectedRole === 'mentor' ? 'e.g. Computer Science' : 'e.g. Student Affairs'} value={department} onChange={(e) => setDepartment(e.target.value)} required /></div>
        </>
      )}
    </>
  );
}
