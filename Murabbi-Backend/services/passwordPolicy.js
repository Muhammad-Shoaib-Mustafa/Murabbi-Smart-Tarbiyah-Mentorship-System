// One password rule for every place a password is set: sign-up, reset,
// change, admin-created accounts and the configured bootstrap admin.
const MIN_LENGTH = 8;
const MAX_LENGTH = 128;

const POLICY_MESSAGE =
  "Password must be 8 to 128 characters and include an uppercase letter, a lowercase letter, a number and a special character.";

function passwordProblem(password) {
  const value = String(password || "");
  if (
    value.length < MIN_LENGTH ||
    value.length > MAX_LENGTH ||
    !/[A-Z]/.test(value) ||
    !/[a-z]/.test(value) ||
    !/\d/.test(value) ||
    !/[^A-Za-z0-9]/.test(value)
  ) {
    return POLICY_MESSAGE;
  }
  return null;
}

module.exports = { passwordProblem, POLICY_MESSAGE, MIN_LENGTH, MAX_LENGTH };
