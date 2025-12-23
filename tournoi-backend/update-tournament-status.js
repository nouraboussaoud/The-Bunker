const mongoose = require('mongoose');
const Tournament = require('./models/Tournament.model');

const MONGODB_URI = 'mongodb://localhost:27017/the_bunker';

async function updateTournamentStatus() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Get tournament ID from command line argument
    const tournamentId = process.argv[2];

    if (!tournamentId) {
      console.log('Usage: node update-tournament-status.js <tournamentId> [newStatus]');
      console.log('Example: node update-tournament-status.js 693731fd06c2f89aa3525ca7 IN_PROGRESS');
      console.log('\nAvailable statuses: UPCOMING, REGISTRATION_OPEN, REGISTRATION_CLOSED, IN_PROGRESS, COMPLETED, CANCELLED');
      console.log('\nListing all tournaments:');
      
      const tournaments = await Tournament.find().select('_id name status participants groups');
      tournaments.forEach(t => {
        console.log(`\nID: ${t._id}`);
        console.log(`Name: ${t.name}`);
        console.log(`Status: ${t.status}`);
        console.log(`Participants: ${t.participants?.length || 0}`);
        console.log(`Groups: ${t.groups?.length || 0}`);
      });
      
      process.exit(0);
    }

    const newStatus = process.argv[3] || 'IN_PROGRESS';

    // Find tournament
    const tournament = await Tournament.findById(tournamentId);

    if (!tournament) {
      console.log('❌ Tournament not found');
      process.exit(1);
    }

    console.log('\nBefore update:');
    console.log('Name:', tournament.name);
    console.log('Status:', tournament.status);
    console.log('Groups:', tournament.groups?.length || 0);

    // Update status
    tournament.status = newStatus;
    
    // If resetting to IN_PROGRESS, clear groups
    if (newStatus === 'IN_PROGRESS' || newStatus === 'REGISTRATION_OPEN') {
      const shouldClearGroups = process.argv[4] === 'clear-groups';
      if (shouldClearGroups) {
        tournament.groups = [];
        console.log('\n🗑️  Cleared groups');
      }
    }

    await tournament.save();

    console.log('\n✅ Tournament updated successfully!');
    console.log('New Status:', tournament.status);
    console.log('Groups:', tournament.groups?.length || 0);
    
    console.log('\nYou can now generate groups at:');
    console.log(`http://localhost:5173/admin/tournaments/${tournament._id}/draw`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

updateTournamentStatus();
