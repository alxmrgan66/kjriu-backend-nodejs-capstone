const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const connectToDatabase = require('../models/db');

const router = express.Router();

function secret() {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is required');
    }
    return process.env.JWT_SECRET;
}

router.post('/register', async (req, res, next) => {
    try {
        const { email, password, firstName, lastName } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                error: 'Email and password required'
            });
        }

        const db = await connectToDatabase();
        const users = db.collection('users');

        if (await users.findOne({ email })) {
            return res.status(409).json({
                error: 'User already exists'
            });
        }

        const user = {
            email,
            firstName,
            lastName,
            password: await bcrypt.hash(password, 10)
        };

        const result = await users.insertOne(user);

        const token = jwt.sign({ email }, secret(), {
            expiresIn: '1h'
        });

        res.status(201).json({
            message: 'User registered successfully',
            userId: result.insertedId,
            token
        });
    } catch (e) {
        next(e);
    }
});

router.post('/login', async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const db = await connectToDatabase();

        const user = await db.collection('users').findOne({ email });

        if (!user || !password ||
            !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                error: 'Invalid credentials'
            });
        }

        const token = jwt.sign({ email }, secret(), {
            expiresIn: '1h'
        });

        res.json({
            message: 'Login successful',
            token,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName
        });
    } catch (e) {
        next(e);
    }
});

async function updateUser(req, res, next) {
    try {
        const token = (req.headers.authorization || '')
            .replace(/^Bearer /i, '');

        let decoded;

        try {
            decoded = jwt.verify(token, secret());
        } catch (e) {
            return res.status(401).json({
                error: 'Invalid token'
            });
        }

        const changes = {};

        for (const key of ['firstName', 'lastName']) {
            if (typeof req.body[key] === 'string') {
                changes[key] = req.body[key];
            }
        }

        if (req.body.password) {
            changes.password = await bcrypt.hash(req.body.password, 10);
        }

        const db = await connectToDatabase();

        await db.collection('users').updateOne(
            { email: decoded.email },
            { $set: changes }
        );

        res.json({ message: 'User updated successfully' });
    } catch (e) {
        next(e);
    }
}

router.put('/update', updateUser);
router.put('/update/:email', updateUser);

module.exports = router;
