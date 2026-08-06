import bcrypt from 'bcryptjs';

export function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}
