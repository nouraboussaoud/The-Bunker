const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const Match = require('./models/Match.model');
const Tournament = require('./models/Tournament.model');
const Group = require('./models/Group.model');

const updateGroupMatches = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tournoi-db', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Connected to MongoDB');

    // Find the most recent tournament with groups
    const tournament = await Tournament.findOne({ 
      groups: { $exists: true, $ne: [] } 
    }).sort({ createdAt: -1 });

    if (!tournament) {
      console.log('❌ No tournament with groups found');
      process.exit(1);
    }

    console.log(`📋 Found tournament: ${tournament.name} (${tournament._id})`);

    // Get all groups for this tournament
    const groups = await Group.find({ 
      _id: { $in: tournament.groups } 
    });

    console.log(`📊 Found ${groups.length} groups`);

    let totalUpdated = 0;

    // For each group, update all matches
    for (const group of groups) {
      console.log(`\n🔵 Processing ${group.groupName}...`);
      
      // Get all matches for this group that are PENDING
      const matches = await Match.find({
        tournament: tournament._id,
        group: group._id,
        status: 'PENDING'
      });

      console.log(`   Found ${matches.length} pending matches`);

      for (const match of matches) {
        // Generate random scores
        const score1 = Math.floor(Math.random() * 3) + 1; // 1-3
        const score2 = Math.floor(Math.random() * 3) + 1; // 1-3

        // Determine winner
        let winner = null;
        if (score1 > score2) {
          winner = match.player1;
        } else if (score2 > score1) {
          winner = match.player2;
        }
        // If tied, winner remains null (draw)

        // Update match
        match.player1Score = score1;
        match.player2Score = score2;
        match.winner = winner;
        match.status = 'COMPLETED';
        match.completedAt = new Date();
        await match.save();

        console.log(`   ✓ Match updated: ${score1} - ${score2}`);
        totalUpdated++;

        // Update player standings in group
        if (winner) {
          // Add 3 points to winner
          const winnerIndex = group.standings.findIndex(
            s => s.player.toString() === winner.toString()
          );
          if (winnerIndex !== -1) {
            group.standings[winnerIndex].wins += 1;
            group.standings[winnerIndex].points += 3;
            group.standings[winnerIndex].goalsFor += score1 > score2 ? score1 : score2;
            group.standings[winnerIndex].goalsAgainst += score1 > score2 ? score2 : score1;
          }

          // Update loser
          const loserId = match.player1.toString() === winner.toString() 
            ? match.player2 
            : match.player1;
          const loserIndex = group.standings.findIndex(
            s => s.player.toString() === loserId.toString()
          );
          if (loserIndex !== -1) {
            group.standings[loserIndex].losses += 1;
            group.standings[loserIndex].goalsFor += score1 > score2 ? score2 : score1;
            group.standings[loserIndex].goalsAgainst += score1 > score2 ? score1 : score2;
          }
        } else {
          // Draw - add 1 point to both
          const player1Index = group.standings.findIndex(
            s => s.player.toString() === match.player1.toString()
          );
          const player2Index = group.standings.findIndex(
            s => s.player.toString() === match.player2.toString()
          );

          if (player1Index !== -1) {
            group.standings[player1Index].draws += 1;
            group.standings[player1Index].points += 1;
            group.standings[player1Index].goalsFor += score1;
            group.standings[player1Index].goalsAgainst += score2;
          }
          if (player2Index !== -1) {
            group.standings[player2Index].draws += 1;
            group.standings[player2Index].points += 1;
            group.standings[player2Index].goalsFor += score2;
            group.standings[player2Index].goalsAgainst += score1;
          }
        }

        // Update matches played for both players
        const player1Index = group.standings.findIndex(
          s => s.player.toString() === match.player1.toString()
        );
        const player2Index = group.standings.findIndex(
          s => s.player.toString() === match.player2.toString()
        );
        if (player1Index !== -1) group.standings[player1Index].matchesPlayed += 1;
        if (player2Index !== -1) group.standings[player2Index].matchesPlayed += 1;
      }

      // Calculate goal difference for all players
      group.standings.forEach(standing => {
        standing.goalDifference = standing.goalsFor - standing.goalsAgainst;
      });

      // Sort standings by points, then goal difference, then goals for
      group.standings.sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
        return b.goalsFor - a.goalsFor;
      });

      // Mark group as completed if all matches done
      const remainingMatches = await Match.countDocuments({
        tournament: tournament._id,
        group: group._id,
        status: 'PENDING'
      });

      if (remainingMatches === 0) {
        group.status = 'COMPLETED';
        console.log(`   🏁 ${group.groupName} marked as COMPLETED`);
      }

      await group.save();
    }

    console.log(`\n✅ Successfully updated ${totalUpdated} matches`);
    console.log(`🎯 All group matches are now completed!`);
    console.log(`🚀 You can now generate the bracket from the admin panel`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error updating matches:', error);
    process.exit(1);
  }
};

updateGroupMatches();
