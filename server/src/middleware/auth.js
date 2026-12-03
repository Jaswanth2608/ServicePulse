import { verifyToken } from '../utils/jwt.js';

export function authenticate(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({
            error: 'Authentication required'
        });
    }

    try {
        const token = header.substring(7);
        const decoded = verifyToken(token);

        if (typeof decoded.userId !== 'string') {
            return res.status(401).json({
                error: 'Invalid token'
            });
        }

        req.userId = decoded.userId;

        next();

    } catch (error) {
        return res.status(401).json({
            error: 'Invalid or expired token'
        });
    }
}