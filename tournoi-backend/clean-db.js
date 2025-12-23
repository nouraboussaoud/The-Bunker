const mongoose = require('mongoose');
require('dotenv').config();

const Group = require('./models/Group.model');
const Match = require('./models/Match.model');

async function cleanDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Delete ALL matches (they're corrupted with old schema)
    const deletedMatches = await Match.deleteMany({});
    console.log(`🗑️  Deleted ${deletedMatches.deletedCount} corrupted matches`);

    // Find all groups
    const groups = await Group.find();
    console.log(`\nFound ${groups.length} groups`);

    for (const group of groups) {
      console.log(`\n🔧 Cleaning group: ${group.groupName}`);
      
      // Clear matches array
      group.matches = [];
      
      // Reinitialize leaderboard from players
      if (group.players && group.players.length > 0) {
        group.leaderboard = group.players.map(playerId => ({
          player: playerId,
          MJ: 0,
          V: 0,
          N: 0,
          D: 0,
          BP: 0,
          BC: 0,
          Diff: 0,
          PTS: 0
        }));
        console.log(`  ✅ Reinitialized leaderboard with ${group.leaderboard.length} players`);
      }
      
      // Reset status to PENDING
      group.status = 'PENDING';
      
      await group.save();
      console.log(`  ✅ Group cleaned and ready for new matches`);
    }

    console.log('\n✨ Database cleaned successfully!');
    console.log('📝 Next steps:');
    console.log('   1. Restart backend server');
    console.log('   2. Go to Admin → Tournament → Groups tab');
    console.log('   3. Click "Gérer les Matchs" for a group');
    console.log('   4. Click "Générer les Matchs" to create new matches');
    console.log('   5. Enter scores - they will work correctly now!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error cleaning database:', error);
    process.exit(1);
  }
}

cleanDatabase();
