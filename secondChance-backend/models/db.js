require('dotenv').config();
const { MongoClient } = require('mongodb');

let dbInstance = null;

async function connectToDatabase() {
    if (dbInstance) return dbInstance;

    const client = new MongoClient(
        process.env.MONGO_URL || 'mongodb://127.0.0.1:27017'
    );

    await client.connect();
    dbInstance = client.db(process.env.MONGO_DB || 'secondChance');

    return dbInstance;
}

module.exports = connectToDatabase;
