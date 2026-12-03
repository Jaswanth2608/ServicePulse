import jwt from 'jsonwebtoken';

export function generateToken(userId) {
    return jwt.sign(
        { userId },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || '1d',
            algorithm: 'HS256',
            issuer: 'servicepulse',
            audience: 'servicepulse-api'
        }
    );
}

export function verifyToken(token) {
    return jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ['HS256'],
        issuer: 'servicepulse',
        audience: 'servicepulse-api'
    });
}