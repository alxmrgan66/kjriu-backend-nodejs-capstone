const express = require('express');
const router = express.Router();
const connectToDatabase = require('../models/db');

router.get('/', async (req, res, next) => {
    try {
        const db = await connectToDatabase();
        const collection = db.collection('secondChanceItems');

        let query = {};

        if (req.query.name) {
            const name = String(req.query.name)
                .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

            query.name = { $regex: name, $options: 'i' };
        }

        if (req.query.category) {
            query.category = String(req.query.category);
        }

        if (req.query.condition) {
            query.condition = String(req.query.condition);
        }

        if (req.query.age_years) {
            query.age_years = {
                $lte: parseFloat(req.query.age_years)
            };
        }

        const items = await collection.find(query).toArray();
        res.json(items);
    } catch (e) {
        next(e);
    }
});

module.exports = router;
