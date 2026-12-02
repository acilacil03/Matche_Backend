import jwt from 'jsonwebtoken';

/**
 * Generate JSON Web Token
 * @param {object} user - { id, email, role }
 * @returns {string} token
 */
export const generateToken = (user) => {
  const secret = process.env.JWT_SECRET || 'matche_secret_fallback_key';
  const expiresIn = process.env.JWT_EXPIRES_IN || '1d';

  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    secret,
    { expiresIn }
  );
};

export default generateToken;
