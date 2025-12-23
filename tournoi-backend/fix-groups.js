const mongoose = require('mongoose');
require('dotenv').config();

const Group = require('./models/Group.model');
const Match = require('./models/Match.model');

async function fixGroups() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Delete ALL matches first
    const deletedMatches = await Match.deleteMany({});
    console.log(`🗑️  Deleted ${deletedMatches.deletedCount} matches\n`);

    // Find all groups
    const groups = await Group.find();
    console.log(`Found ${groups.length} groups`);

    for (const group of groups) {
      console.log(`\n🔧 Fixing group: ${group.groupName}`);
      
      // Clear matches array
      group.matches = [];
      
      // Reinitialize leaderboard from players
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
      console.log(`  ✅ Cleared matches array`);
      
      // Reset status
      group.status = 'PENDING';
      
      await group.save();
      console.log(`  ✅ Group saved successfully`);
    }

    console.log('\n✅ All groups fixed! You can now generate new matches.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error fixing groups:', error);
    process.exit(1);
  }
}

fixGroups();
