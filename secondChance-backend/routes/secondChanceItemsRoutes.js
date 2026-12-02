const express = require('express');
const multer = require('multer');
const { ObjectId } = require('mongodb');
const path = require('path');
const router = express.Router();
const connectToDatabase = require('../models/db');

const storage = multer.diskStorage({
    destination: 'public/images',
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + path.basename(file.originalname));
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5000000 }
});

function itemFilter(id) {
    const filters = [{ id: id }];
    if (ObjectId.isValid(id)) {
        filters.push({ _id: new ObjectId(id) });
    }
    return { $or: filters };
}

// GET /api/secondchance/items
router.get('/', async (req, res, next) => {
    try {
        const db = await connectToDatabase();
        const items = await db.collection('secondChanceItems')
            .find({}).toArray();
        res.json(items);
    } catch (e) {
        next(e);
    }
});

// POST /api/secondchance/items
router.post('/', upload.single('file'), async (req, res, next) => {
    try {
        const db = await connectToDatabase();

        const item = {
            ...req.body,
            id: Date.now().toString(),
            date_added: Math.floor(Date.now() / 1000)
        };

        if (req.file) {
            item.image = '/images/' + req.file.filename;
        }

        const result = await db.collection('secondChanceItems')
            .insertOne(item);

        res.status(201).json({
            ...item,
            _id: result.insertedId
        });
    } catch (e) {
        next(e);
    }
});

// GET /api/secondchance/items/:id
router.get('/:id', async (req, res, next) => {
    try {
        const db = await connectToDatabase();
        const item = await db.collection('secondChanceItems')
            .findOne(itemFilter(req.params.id));

        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }

        res.json(item);
    } catch (e) {
        next(e);
    }
});

router.put('/:id', async (req, res, next) => {
    try {
        const db = await connectToDatabase();
        const { _id, ...changes } = req.body;

        const result = await db.collection('secondChanceItems')
            .updateOne(itemFilter(req.params.id), { $set: changes });

        res.status(result.matchedCount ? 200 : 404).json(result);
    } catch (e) {
        next(e);
    }
});

router.delete('/:id', async (req, res, next) => {
    try {
        const db = await connectToDatabase();

        const result = await db.collection('secondChanceItems')
            .deleteOne(itemFilter(req.params.id));

        res.status(result.deletedCount ? 200 : 404).json(result);
    } catch (e) {
        next(e);
    }
});

module.exports = router;
