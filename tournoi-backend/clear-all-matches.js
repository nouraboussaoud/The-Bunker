const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/the_bunker';

async function clearAllMatches() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Delete all matches
    const matchesResult = await mongoose.connection.db.collection('matches').deleteMany({});
    console.log(`🗑️  Deleted ${matchesResult.deletedCount} matches from matches collection`);

    // Clear match references from groups and reset rounds
    const groupsResult = await mongoose.connection.db.collection('groups').updateMany(
      {},
      { 
        $set: { 
          matches: [],
          currentRound: 1,
          totalRounds: 1,
          status: 'ACTIVE'
        } 
      }
    );
    console.log(`📝 Updated ${groupsResult.modifiedCount} groups (cleared matches, reset rounds)`);

    // Reset leaderboard in groups
    const leaderboardResult = await mongoose.connection.db.collection('groups').updateMany(
      {},
      { 
        $set: { 
          'leaderboard.$[].MJ': 0,
          'leaderboard.$[].V': 0,
          'leaderboard.$[].N': 0,
          'leaderboard.$[].D': 0,
          'leaderboard.$[].BP': 0,
          'leaderboard.$[].BC': 0,
          'leaderboard.$[].Diff': 0,
          'leaderboard.$[].PTS': 0
        } 
      }
    );
    console.log(`📊 Reset leaderboard for ${leaderboardResult.modifiedCount} groups`);

    // Verify deletion
    const remainingMatches = await mongoose.connection.db.collection('matches').countDocuments();
    console.log(`\n📌 Remaining matches: ${remainingMatches}`);

    if (remainingMatches === 0) {
      console.log('✨ All matches successfully deleted!');
    } else {
      console.log('⚠️  Warning: Some matches still exist');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

clearAllMatches();
