const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/the_bunker';

async function clearMatches() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const result = await mongoose.connection.db.collection('matches').deleteMany({});
    console.log(`🗑️  Deleted ${result.deletedCount} matches`);

    // Also clear match references from groups
    const groupsResult = await mongoose.connection.db.collection('groups').updateMany(
      {},
      { $set: { matches: [] } }
    );
    console.log(`📝 Updated ${groupsResult.modifiedCount} groups (cleared match references)`);

    console.log('✨ Done!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

clearMatches();
