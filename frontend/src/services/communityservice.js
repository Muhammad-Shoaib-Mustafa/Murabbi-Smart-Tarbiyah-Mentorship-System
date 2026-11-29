
const createId = () =>
  `community-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const communityService = {
  createProgram(program = {}) {
    return {
      ...program,
      id: program.id || createId(),
      title: String(program.title || '').trim(),
      createdAt: program.createdAt || new Date().toISOString(),
    };
  },

  createRegistration({ program = {}, student = {} } = {}) {
    return {
      id: createId(),
      programId: program.id || '',
      programTitle: program.title || 'Community initiative',
      studentEmail: student.email || '',
      studentName:
        student.fullName || student.name || student.email || 'Student',
      joinedAt: new Date().toISOString(),
      status: 'Registered',
      hours: 0,
    };
  },

  isRegistered(records = [], program = {}, email = '') {
    const normalizedEmail = String(email).trim().toLowerCase();

    return records.some((record) => {
      const recordEmail = String(
        record.studentEmail || record.email || ''
      ).trim().toLowerCase();

      const sameProgram =
        record.programId === program.id ||
        record.programTitle === program.title ||
        record.programName === program.title;

      return recordEmail === normalizedEmail && sameProgram;
    });
  },
};
