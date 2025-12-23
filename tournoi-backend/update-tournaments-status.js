const mongoose = require('mongoose');
const Tournament = require('./models/Tournament.model');
require('dotenv').config();

const updateTournamentStatus = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Get all tournaments
    const tournaments = await Tournament.find({});
    console.log(`Found ${tournaments.length} tournaments`);

    // Update each tournament status
    for (const tournament of tournaments) {
      const oldStatus = tournament.status;
      tournament.updateStatus();
      await tournament.save();
      console.log(`Updated tournament "${tournament.name}": ${oldStatus} -> ${tournament.status}`);
    }

    console.log('\nAll tournaments updated successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error updating tournaments:', error);
    process.exit(1);
  }
};

updateTournamentStatus();
